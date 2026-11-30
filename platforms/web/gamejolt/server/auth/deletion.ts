import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {deleteAccountForUser} from "../../../../../firebase-functions/src/profile/accountDeletion/deleteAccountData";
import {getJestAccountDeletionRef, assertNoActiveJestAccountOperations} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {GAMEJOLT_MAX_GENERATION, gameJoltConfiguredGameId} from "./config";
import {GAMEJOLT_IDENTITY_COLLECTION, isGameJoltUid, validGameJoltGeneration} from "./identity";
import {providerCredentials, type GameJoltCredentials} from "./proof";
import {gameJoltRequest, GameJoltRejected} from "../api/client";
import {gameJoltVerificationEpoch} from "./provision";

/** A verified Firebase account may delete only its own server-bound generation. */
export async function deleteGameJoltAccountGeneration(identity: {uid: string; accountGeneration: number; identityId: string},
  credentials: GameJoltCredentials, verifiedEpoch: string): Promise<number> {
  if (!isGameJoltUid(identity.uid) || !validGameJoltGeneration(identity.accountGeneration)) throw new Error("invalid-gamejolt-deletion");
  const db = admin.firestore();
  const gameId = gameJoltConfiguredGameId();
  const uidHash = createHash("sha256").update(identity.uid).digest("hex");
  const exhausted = identity.accountGeneration === GAMEJOLT_MAX_GENERATION;
  const nextGeneration = exhausted ? identity.accountGeneration : identity.accountGeneration + 1;
  const matches = await db.collection(GAMEJOLT_IDENTITY_COLLECTION).where("uid", "==", identity.uid).limit(2).get();
  if (matches.empty) {
    const completed = await db.collection(GAMEJOLT_IDENTITY_COLLECTION).where("lastDeletedUidHash", "==", uidHash).limit(2).get();
    const value = completed.size === 1 ? completed.docs[0].data() : undefined;
    const guard = await getJestAccountDeletionRef(db, identity.uid).get();
    if (value?.provider !== "gamejolt" || value.gameId !== gameId || value.identityId !== identity.identityId || value.identityId !== completed.docs[0]?.id ||
        value.accountGeneration !== nextGeneration || value.status !== (exhausted ? "exhausted" : "active") ||
        value.lastDeletedUidHash !== uidHash || guard.data()?.cleanupComplete !== true) throw new Error("gamejolt-deletion-unavailable");
    return nextGeneration;
  }
  if (matches.size !== 1) throw new Error("gamejolt-identity-conflict");
  const ref = matches.docs[0].ref;
  const valid = (value: FirebaseFirestore.DocumentData | undefined) => identity.identityId === ref.id && value?.provider === "gamejolt" &&
    value.gameId === gameId && value.identityId === ref.id && /^gamejolt_[a-f0-9]{64}$/u.test(ref.id) &&
    value.uid === identity.uid && value.accountGeneration === identity.accountGeneration;
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    if (gameJoltVerificationEpoch(snapshot) !== verifiedEpoch) throw new Error("gamejolt-verification-epoch-changed");
    const value = snapshot.data();
    if (!valid(value) || !["active", "deleting"].includes(value!.status)) throw new Error("gamejolt-identity-conflict");
    if (value!.status === "active") transaction.update(ref, {status: "deleting", deletionStartedAt: admin.firestore.FieldValue.serverTimestamp()});
  });
  // Fence every canonical and native operation before checking that earlier writes have drained.
  // Raw native credentials remain only in this request. Any failed phase is safe to retry.
  const guard = getJestAccountDeletionRef(db, identity.uid);
  await guard.set({schemaVersion: 1, recreationBlocked: true, deletedAt: admin.firestore.FieldValue.serverTimestamp()}, {merge: true});
  await assertNoActiveJestAccountOperations(guard);
  for (const name of ["preferences", "player"]) {
    try {
      await gameJoltRequest("data-store/remove/", {...providerCredentials(credentials), key: `rq:${identity.uid}:${identity.accountGeneration}:${name}`});
    } catch (error) {if (!(error instanceof GameJoltRejected && error.missingKey)) throw error;}
  }
  await gameJoltRequest("sessions/close/", providerCredentials(credentials)).catch(() => {});
  await ref.update({nativeCleanupComplete: true});
  await deleteAccountForUser(identity.uid);
  await db.runTransaction(async transaction => {
    const [provider, guard] = await transaction.getAll(ref, getJestAccountDeletionRef(db, identity.uid));
    if (!valid(provider.data()) || provider.data()?.status !== "deleting" || provider.data()?.nativeCleanupComplete !== true || guard.data()?.cleanupComplete !== true) {
      throw new Error("gamejolt-deletion-incomplete");
    }
    transaction.update(ref, {uid: null, accountGeneration: nextGeneration, generationStartedAtMs: null,
      status: exhausted ? "exhausted" : "active", lastDeletedUidHash: uidHash,
      lastDeletedTokenFingerprint: provider.data()!.tokenFingerprint, tokenFingerprint: admin.firestore.FieldValue.delete(),
      lastDeletedAt: admin.firestore.FieldValue.serverTimestamp(), deletionStartedAt: admin.firestore.FieldValue.delete()});
  });
  return nextGeneration;
}
