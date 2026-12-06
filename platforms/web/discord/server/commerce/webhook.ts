import {createHash, createPublicKey, verify} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onRequestWithSentry, onScheduleWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {discordApplicationId, discordBotToken, snowflake} from "../auth/config";
import {DISCORD_IDENTITIES, discordIdentityId, isDiscordUid, validDiscordGeneration, readDiscordIdentityForUid} from "../auth/identity";
import {discordObject} from "../api/client";
import {discordCommerceCatalog} from "./catalog";
import {reconcileDiscordForUser} from "./reconcile";
import {reportDiscordQueueHealth, type DiscordQueueOutcomes} from "./queueHealth";

/** Acknowledge only after durable enqueue. Secrets and unsigned events never enter fulfillment. */
export const discordCommerceWebhook = onRequestWithSentry("discordCommerceWebhook", {
  region: "us-central1", invoker: "public", timeoutSeconds: 10, minInstances: 0,
}, async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST" || !request.is("application/json") || request.rawBody.byteLength > 64_000) {response.status(400).end(); return;}
  const key = process.env.DISCORD_APPLICATION_PUBLIC_KEY ?? "";
  const signature = request.get("X-Signature-Ed25519") ?? "", timestamp = request.get("X-Signature-Timestamp") ?? "";
  if (!/^[a-f0-9]{64}$/iu.test(key) || !/^[a-f0-9]{128}$/iu.test(signature) || !/^[0-9]{10}$/u.test(timestamp) || Math.abs(Date.now() - Number(timestamp) * 1000) > 15 * 60_000) {response.status(401).end(); return;}
  try {
    const publicKey = createPublicKey({key: Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"), Buffer.from(key, "hex")]), format: "der", type: "spki"});
    if (!verify(null, Buffer.concat([Buffer.from(timestamp), request.rawBody]), publicKey, Buffer.from(signature, "hex"))) {response.status(401).end(); return;}
  } catch {response.status(401).end(); return;}
  try {
    const payload = discordObject(request.body); const applicationId = discordApplicationId();
    if (payload.application_id !== applicationId || payload.version !== 1) {response.status(400).end(); return;}
    if (payload.type === 0) {response.status(204).end(); return;}
    if (payload.type !== 1) {response.status(400).end(); return;}
    const event = discordObject(payload.event);
    if (!["ENTITLEMENT_CREATE", "ENTITLEMENT_UPDATE", "ENTITLEMENT_DELETE"].includes(String(event.type))) {response.status(204).end(); return;}
    const item = discordObject(event.data);
    if (!snowflake(item.id) || !snowflake(item.user_id) || item.application_id !== applicationId || typeof event.timestamp !== "string" ||
      !Number.isFinite(Date.parse(event.timestamp))) {response.status(400).end(); return;}
    const db = admin.firestore(); const identityId = discordIdentityId(applicationId, item.user_id);
    const provider = (await db.collection(DISCORD_IDENTITIES).doc(identityId).get()).data();
    // Purchases before first play are recovered via the server inventory after native sign-in.
    if (provider?.status !== "active" || !isDiscordUid(provider.uid ?? "") || !validDiscordGeneration(provider.accountGeneration)) {response.status(204).end(); return;}
    const id = createHash("sha256").update(`${applicationId}\0${item.id}\0${event.type}\0${event.timestamp}`).digest("hex");
    const ref = db.doc(`discordCommerceEvents/${id}`);
    await runWithJestAccountOperationLease(provider.uid, 10, () => db.runTransaction(async transaction => {
      await readDiscordIdentityForUid(transaction, db, provider.uid, provider.accountGeneration);
      if ((await transaction.get(ref)).exists) return;
      transaction.create(ref, {uid: provider.uid, generation: provider.accountGeneration, identityId, entitlementId: item.id,
        state: "pending", attempts: 0, nextAttemptAt: new Date(), createdAt: new Date()});
    }));
    response.status(204).end();
  } catch {response.status(503).end();}
});

/** Retried, bounded delivery also handles revocations while the player is offline. */
export const processDiscordCommerceEvents = onScheduleWithSentry("processDiscordCommerceEvents", {
  schedule: "every 5 minutes", timeZone: "Etc/UTC", timeoutSeconds: 120, minInstances: 0, secrets: [discordBotToken],
}, async () => {
  if (!discordCommerceCatalog().enabled) return;
  const db = admin.firestore();
  const outcomes: DiscordQueueOutcomes = {selected: 0, completed: 0, retired: 0, deferred: 0, interrupted: true};
  try {
    const pending = await db.collection("discordCommerceEvents").where("nextAttemptAt", "<=", new Date()).orderBy("nextAttemptAt").limit(2).get();
    outcomes.selected = pending.size;
    for (const job of pending.docs) {
      const data = job.data(); if (!isDiscordUid(data.uid ?? "") || !validDiscordGeneration(data.generation) || !snowflake(data.entitlementId)) throw new Error("discord-invalid-event-job");
      const identity = (await db.collection(DISCORD_IDENTITIES).doc(data.identityId).get()).data();
      if (identity?.uid !== data.uid || identity?.accountGeneration !== data.generation || identity?.status !== "active") {await job.ref.update({state: "retired", nextAttemptAt: admin.firestore.FieldValue.delete(), expiresAt: new Date(Date.now() + 30 * 86_400_000)}); outcomes.retired++; continue;}
      try {
        await runWithJestAccountOperationLease(data.uid, 60, () => reconcileDiscordForUser(data.uid, data.generation, {entitlementId: data.entitlementId}));
        await job.ref.update({state: "completed", completedAt: new Date(), nextAttemptAt: admin.firestore.FieldValue.delete(), expiresAt: new Date(Date.now() + 30 * 86_400_000)});
        outcomes.completed++;
      } catch {
        const attempts = Math.min(20, (Number.isSafeInteger(data.attempts) ? data.attempts : 0) + 1);
        await job.ref.update({attempts, nextAttemptAt: new Date(Date.now() + Math.min(3_600_000, 30_000 * 2 ** attempts))});
        outcomes.deferred++;
      }
    }
    outcomes.interrupted = false;
  } finally {await reportDiscordQueueHealth(db, outcomes);}
});
