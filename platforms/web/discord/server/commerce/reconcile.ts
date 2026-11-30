import {createHash} from "node:crypto";
import {HttpsError} from "firebase-functions/v2/https";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onCallWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {browserCallableSecurityOptions} from "../../../../../firebase-functions/src/shared/callableSecurity";
import {DISCORD_IDENTITIES, assertDiscordClaims, readDiscordIdentityForUid, type DiscordIdentity} from "../auth/identity";
import {discordApplicationId, discordBotToken, requireDiscordSecret, snowflake} from "../auth/config";
import {discordApi, discordObject} from "../api/client";
import {withDiscordApiDeadline, discordRequestTimeout} from "../api/deadline";
import {discordCommerceCatalog} from "./catalog";
const options = {...browserCallableSecurityOptions, secrets: [discordBotToken]};
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
function entitlement(value: unknown, identity: DiscordIdentity, test: boolean) {
  const item = discordObject(value);
  if (!snowflake(item.id) || !snowflake(item.sku_id) || item.application_id !== identity.applicationId || item.user_id !== identity.discordUserId ||
      typeof item.deleted !== "boolean" || item.guild_id != null || typeof item.consumed !== "boolean" ||
      !(test ? item.type === 4 : [1, 3, 5, 6, 7].includes(item.type as number))) throw new Error("discord-invalid-entitlement");
  const date = (value: unknown) => value == null ? null : typeof value === "string" && Number.isFinite(Date.parse(value)) ? Date.parse(value) : NaN;
  const start = date(item.starts_at), end = date(item.ends_at);
  if (Number.isNaN(start) || Number.isNaN(end)) throw new Error("discord-invalid-entitlement");
  const createdAtMs = Number((BigInt(item.id) >> 22n) + 1420070400000n);
  return {id: item.id, skuId: item.sku_id, consumed: item.consumed,
    valid: !item.deleted && (start === null || start <= Date.now()) && (end === null || end > Date.now()), createdAtMs};
}
async function verifiedCatalog() {
  const catalog = discordCommerceCatalog(); if (!catalog.enabled) return catalog;
  const values = await discordApi(`/applications/${discordApplicationId()}/skus`, `Bot ${requireDiscordSecret(discordBotToken.value())}`);
  if (!Array.isArray(values) || values.length > 1000) throw new Error("discord-invalid-catalog");
  for (const product of catalog.products) {
    const matches = values.map(discordObject).filter(sku => sku.id === product.skuId);
    if (matches.length !== 1 || matches[0].application_id !== discordApplicationId() || matches[0].type !== 3) throw new Error("discord-invalid-sku");
  }
  return catalog;
}
export const getDiscordCommerceConfiguration = onCallWithSentry("getDiscordCommerceConfiguration", options, async request => withDiscordApiDeadline(30_000, async () => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Authentication required.");
  const uid = request.auth.uid; const generation = assertDiscordClaims(uid, request.auth.token); const db = admin.firestore();
  const purchaseDebt = await db.runTransaction(async transaction => {
    const identity = await readDiscordIdentityForUid(transaction, db, uid, generation);
    const value = (await transaction.get(db.collection(DISCORD_IDENTITIES).doc(identity.identityId))).data()?.purchaseDebt ?? 0;
    if (!Number.isSafeInteger(value) || value < 0 || value > 1_000_000_000) throw new Error("discord-invalid-debt");
    return value as number;
  });
  return {...await verifiedCatalog(), purchaseDebt};
}));
export const reconcileDiscordEntitlements = onCallWithSentry("reconcileDiscordEntitlements", options, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Authentication required.");
  return reconcileDiscordForUser(request.auth.uid, assertDiscordClaims(request.auth.uid, request.auth.token), request.data);
});
/** Internal worker entry; callers must own the canonical account operation lease. */
export function reconcileDiscordForUser(uid: string, generation: number, data: unknown) {
  return withDiscordApiDeadline(30_000, async () => {
  const db = admin.firestore();
  const identity = await db.runTransaction(transaction => readDiscordIdentityForUid(transaction, db, uid, generation));
  const input = discordObject(data);
  if (Object.keys(input).some(key => key !== "entitlementId" && key !== "before") || input.entitlementId !== undefined && !snowflake(input.entitlementId) || input.before !== undefined && !snowflake(input.before)) throw new HttpsError("invalid-argument", "Invalid entitlement request.");
  const catalog = await verifiedCatalog();
  if (!catalog.enabled) return {enabled: false, grants: [], next: null};
  const authorization = `Bot ${requireDiscordSecret(discordBotToken.value())}`; const path = `/applications/${identity.applicationId}/entitlements`;
  const params = new URLSearchParams({user_id: identity.discordUserId, sku_ids: catalog.products.map(product => product.skuId).join(","), limit: "5", exclude_ended: "false", exclude_deleted: "false"});
  params.set("before", typeof input.before === "string" ? input.before : "18446744073709551615");
  const listed: unknown = input.entitlementId ? [await discordApi(`${path}/${input.entitlementId}`, authorization)] : await discordApi(`${path}?${params}`, authorization);
  if (!Array.isArray(listed) || listed.length > 5) throw new Error("discord-entitlement-limit");
  const grants: {entitlementId: string; productId: string; coinsAwarded: number; newCoins: number}[] = [];
  let next: string | null = null;
  listed.sort((left, right) => BigInt(String(discordObject(left).id)) > BigInt(String(discordObject(right).id)) ? -1 : 1);
  for (const item of listed) {
    discordRequestTimeout();
    const candidate = entitlement(item, identity, catalog.test);
    const product = catalog.products.find(product => product.skuId === candidate.skuId);
    if (!product || identity.accountGeneration > 1 && candidate.createdAtMs <= identity.generationStartedAtMs) {next = candidate.id; continue;}
    // Re-read immediately before grant; client events and list snapshots are discovery only.
    const verified = entitlement(await discordApi(`${path}/${candidate.id}`, authorization), identity, catalog.test);
    if (verified.skuId !== product.skuId) throw new Error("discord-entitlement-changed");
    const receipt = db.doc(`discordEntitlementGrants/${hash(`${identity.applicationId}\0${verified.id}`)}`);
    const outcome = await db.runTransaction(async transaction => {
      await readDiscordIdentityForUid(transaction, db, uid, generation);
      const [existing, profile, provider] = await transaction.getAll(receipt, db.doc(`users/${uid}`), db.collection(DISCORD_IDENTITIES).doc(identity.identityId));
      discordRequestTimeout();
      const coins = profile.data()?.coins;
      const debt = provider.data()?.purchaseDebt ?? 0;
      if (!Number.isSafeInteger(debt) || debt < 0 || debt > 1_000_000_000) throw new Error("discord-invalid-debt");
      if (!Number.isSafeInteger(coins) || coins < 0 || coins > 1_000_000_000) throw new Error("discord-invalid-balance");
      if (existing.exists) {
        if (existing.data()?.ownerHash !== hash(uid) || existing.data()?.skuId !== product.skuId || existing.data()?.accountGeneration !== generation) return null;
        if (existing.data()?.reversed === true) return null;
        if (!verified.valid) {
          const granted = existing.data()?.coins;
          if (!Number.isSafeInteger(granted) || granted < 0) throw new Error("discord-invalid-receipt");
          const reclaimed = Math.min(coins, granted);
          if (debt + granted - reclaimed > 1_000_000_000) throw new Error("discord-debt-limit");
          transaction.update(profile.ref, {coins: coins - reclaimed});
          transaction.update(provider.ref, {purchaseDebt: debt + granted - reclaimed});
          transaction.update(receipt, {reversed: true, reversedAt: admin.firestore.FieldValue.serverTimestamp()});
          return null;
        }
        return {entitlementId: verified.id, productId: product.productId, coinsAwarded: 0, newCoins: coins as number};
      }
      if (verified.consumed || !verified.valid) return null;
      const repaid = Math.min(debt, product.coins);
      const newCoins = coins + product.coins - repaid; if (!Number.isSafeInteger(newCoins) || newCoins > 1_000_000_000) throw new Error("discord-balance-limit");
      transaction.create(receipt, {ownerHash: hash(uid), accountGeneration: generation, skuId: product.skuId, coins: product.coins, reversed: false, grantedAt: admin.firestore.FieldValue.serverTimestamp()});
      transaction.update(profile.ref, {coins: newCoins, hasPurchasedApp: true});
      transaction.update(provider.ref, {purchaseDebt: debt - repaid});
      return {entitlementId: verified.id, productId: product.productId, coinsAwarded: product.coins - repaid, newCoins};
    });
    if (!outcome) {next = candidate.id; continue;}
    grants.push(outcome);
    // A lost consume response is retried only after the durable receipt has been observed.
    if (!verified.consumed) await discordApi(`${path}/${verified.id}/consume`, authorization, {method: "POST"});
    next = candidate.id;
  }
  return {enabled: true, grants, next: listed.length === 5 ? next : null};
  });
}
