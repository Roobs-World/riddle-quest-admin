import {z} from "zod";
import {HttpsError} from "firebase-functions/v2/https";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onCallWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {browserCallableSecurityOptions} from "../../../../../firebase-functions/src/shared/callableSecurity";
import {assertDiscordClaims, readDiscordIdentityForUid} from "../auth/identity";
const inputSchema = z.discriminatedUnion("operation", [
  z.object({operation: z.literal("read")}).strict(),
  z.object({operation: z.literal("write"), key: z.enum(["preferences", "player"]), value: z.unknown()}).strict(),
]);
/** Untrusted recovery projections never supply canonical balances, progress or identity. */
export const discordStorage = onCallWithSentry("discordStorage", browserCallableSecurityOptions, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Authentication required.");
  const uid = request.auth.uid; const generation = assertDiscordClaims(uid, request.auth.token);
  const input = inputSchema.parse(request.data); const db = admin.firestore(); const ref = db.doc(`users/${uid}/discord/state`);
  if (input.operation === "write" && Buffer.byteLength(JSON.stringify(input.value) ?? "", "utf8") > 250_000) throw new HttpsError("invalid-argument", "Save is too large.");
  return db.runTransaction(async transaction => {
    await readDiscordIdentityForUid(transaction, db, uid, generation);
    const current = await transaction.get(ref);
    if (input.operation === "read") return {preferences: current.data()?.preferences ?? null, player: current.data()?.player ?? null};
    transaction.set(ref, {[input.key]: input.value, updatedAt: admin.firestore.FieldValue.serverTimestamp()}, {merge: true});
    return {saved: true};
  });
});
