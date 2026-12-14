import {createHash, randomBytes} from "node:crypto";
import {getAppCheck} from "firebase-admin/app-check";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onProtectedJsonRequestWithSentry} from "../../../../../firebase-functions/src/shared/protectedJsonHttp";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {DISCORD_APP_CHECK_TTL_MS, discordAuthConfiguration, discordBotToken, discordClientSecret, discordUidSecret, requireDiscordSecret, snowflake} from "./config";
import {acceptDiscordRequest, consumeDiscordAuthQuota} from "./http";
import {discordApi, discordObject} from "../api/client";
import {validDiscordInstance, verifyDiscordMembership} from "../multiplayer/membership";
import {provisionDiscordIdentity} from "./provision";
import {DISCORD_IDENTITIES, discordIdentityId, readDiscordIdentityForUid, validDiscordGeneration, isDiscordUid} from "./identity";
import {deleteDiscordAccountGeneration} from "./deletion";
const options = {region: "us-central1", timeoutSeconds: 60, minInstances: 0, invoker: "public" as const, secrets: [discordBotToken, discordClientSecret, discordUidSecret]};
const boundary = {acceptRequest: acceptDiscordRequest, maxDecodedBodyBytes: 6000};
export const beginDiscordAuthorization = onProtectedJsonRequestWithSentry("beginDiscordAuthorization", options, async (request, response) => {
  try {
    const body = discordObject(request.body);
    if (Object.keys(body).length !== 1 || !validDiscordInstance(body.instanceId)) throw new Error("invalid-request");
    if (!await consumeDiscordAuthQuota(request.ip ?? "unknown", requireDiscordSecret(discordUidSecret.value()))) { response.status(429).json({error: "rate-limited"}); return; }
    const requestId = randomBytes(32).toString("base64url"); const verifier = randomBytes(48).toString("base64url"); const issuedAtMs = Date.now();
    await admin.firestore().doc(`discordAuthorizationRequests/${createHash("sha256").update(requestId).digest("hex")}`).create({
      verifier, instanceId: body.instanceId, issuedAtMs, expiresAt: new Date(issuedAtMs + 300_000), status: "pending",
    });
    response.json({requestId, challenge: createHash("sha256").update(verifier).digest("base64url")});
  } catch { response.status(400).json({error: "authorization-unavailable"}); }
}, boundary);
export const exchangeDiscordIdentity = onProtectedJsonRequestWithSentry("exchangeDiscordIdentity", options, async (request, response) => {
  try {
    const config = discordAuthConfiguration(); const body = discordObject(request.body);
    if (Object.keys(body).some(key => !["requestId", "code", "recreate"].includes(key)) || typeof body.requestId !== "string" || !/^[A-Za-z0-9_-]{43}$/u.test(body.requestId) ||
      typeof body.code !== "string" || body.code.length < 8 || body.code.length > 4096 || typeof body.recreate !== "boolean") throw new Error("invalid-request");
    const secret = requireDiscordSecret(discordUidSecret.value());
    if (!await consumeDiscordAuthQuota(request.ip ?? "unknown", secret)) { response.status(429).json({error: "rate-limited"}); return; }
    const db = admin.firestore(); const ref = db.doc(`discordAuthorizationRequests/${createHash("sha256").update(body.requestId).digest("hex")}`);
    const challenge = await db.runTransaction(async transaction => {
      const value = (await transaction.get(ref)).data();
      const expiresAtMs: unknown = value?.expiresAt?.toMillis?.();
      if (value?.status !== "pending" || !Number.isSafeInteger(expiresAtMs) || (expiresAtMs as number) <= Date.now() ||
        !Number.isSafeInteger(value.issuedAtMs) || value.issuedAtMs < 0 || value.issuedAtMs > Date.now() ||
        (expiresAtMs as number) !== value.issuedAtMs + 300_000 ||
        typeof value.verifier !== "string" || !/^[A-Za-z0-9_-]{64}$/u.test(value.verifier) || !validDiscordInstance(value.instanceId)) throw new Error("authorization-expired");
      transaction.update(ref, {status: "claimed", verifier: admin.firestore.FieldValue.delete()});
      return {verifier: value.verifier, instanceId: value.instanceId, issuedAtMs: value.issuedAtMs as number};
    });
    const token = discordObject(await discordApi("/oauth2/token", "", {method: "POST", body: new URLSearchParams({
      client_id: config.applicationId, client_secret: requireDiscordSecret(discordClientSecret.value()), grant_type: "authorization_code", code: body.code, code_verifier: challenge.verifier,
    })}));
    if (typeof token.access_token !== "string" || token.access_token.length < 10 || token.access_token.length > 4096 || token.token_type !== "Bearer" ||
      typeof token.scope !== "string" || !["identify", "rpc.activities.write", "guilds.members.read"].every(scope => (token.scope as string).split(" ").includes(scope))) throw new Error("discord-invalid-token");
    const authorization = `Bearer ${token.access_token}`;
    const [authorizationData, userData] = await Promise.all([discordApi("/oauth2/@me", authorization), discordApi("/users/@me", authorization)]);
    const oauth = discordObject(authorizationData); const user = discordObject(userData);
    if (discordObject(oauth.application).id !== config.applicationId || !snowflake(user.id) || discordObject(oauth.user).id !== user.id ||
      !Array.isArray(oauth.scopes) || !["identify", "rpc.activities.write", "guilds.members.read"].every(scope => (oauth.scopes as unknown[]).includes(scope))) throw new Error("discord-invalid-identity");
    await verifyDiscordMembership(challenge.instanceId, user.id);
    // A fresh native proof may only resume a deletion already authorized and fenced by its owner.
    const identityId = discordIdentityId(config.applicationId, user.id);
    const deleting = (await db.collection(DISCORD_IDENTITIES).doc(identityId).get()).data();
    if (deleting?.status === "deleting") {
      if (deleting.provider !== "discord" || deleting.identityId !== identityId || deleting.applicationId !== config.applicationId ||
        deleting.discordUserId !== user.id || !isDiscordUid(deleting.uid ?? "") || !validDiscordGeneration(deleting.accountGeneration) ||
        deleting.accountGeneration > 1 && (!Number.isSafeInteger(deleting.lastDeletedAt?.toMillis?.()) || challenge.issuedAtMs <= deleting.lastDeletedAt.toMillis())) throw new Error("discord-fresh-authorization-required");
      await deleteDiscordAccountGeneration({uid: deleting.uid, accountGeneration: deleting.accountGeneration});
      response.status(409).json({error: "account-deleted"}); return;
    }
    const identity = await provisionDiscordIdentity(config.applicationId, user.id, secret, challenge.issuedAtMs, body.recreate);
    const credentials = await runWithJestAccountOperationLease(identity.uid, 60, async () => {
      await db.runTransaction(transaction => readDiscordIdentityForUid(transaction, db, identity.uid, identity.accountGeneration));
      const [customToken, appCheck] = await Promise.all([
        admin.auth().createCustomToken(identity.uid, {provider: "discord", accountGeneration: identity.accountGeneration, discordInstanceId: challenge.instanceId}),
        getAppCheck().createToken(config.firebaseAppId, {ttlMillis: DISCORD_APP_CHECK_TTL_MS}),
      ]);
      return {customToken, appCheckToken: appCheck.token, appCheckExpiresInMs: DISCORD_APP_CHECK_TTL_MS};
    });
    response.json({...credentials, accessToken: token.access_token, discordUserId: user.id, uid: identity.uid, accountGeneration: identity.accountGeneration});
  } catch (error) {
    const deleted = error instanceof Error && error.message === "discord-account-deleted";
    response.status(deleted ? 409 : 401).json({error: deleted ? "account-deleted" : "authorization-unavailable"});
  }
}, boundary);
