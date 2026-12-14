import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {deleteAccountForUser} from "../../../../../firebase-functions/src/profile/accountDeletion/deleteAccountData";
import {getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {CRAZYGAMES_MAX_GENERATION, crazyGamesConfiguredGameId} from "./config";
import {CRAZYGAMES_IDENTITY_COLLECTION, isCrazyGamesUid, validCrazyGamesGeneration} from "./identity";

/** A verified Firebase account may delete only its own server-bound generation. */
export async function deleteCrazyGamesAccountGeneration(identity: {uid: string; accountGeneration: number}): Promise<number> {
  if (!isCrazyGamesUid(identity.uid) || !validCrazyGamesGeneration(identity.accountGeneration)) throw new Error("invalid-crazygames-deletion");
  const db = admin.firestore();
  const gameId = crazyGamesConfiguredGameId();
  const uidHash = createHash("sha256").update(identity.uid).digest("hex");
  const exhausted = identity.accountGeneration === CRAZYGAMES_MAX_GENERATION;
  const nextGeneration = exhausted ? identity.accountGeneration : identity.accountGeneration + 1;
  const matches = await db.collection(CRAZYGAMES_IDENTITY_COLLECTION).where("uid", "==", identity.uid).limit(2).get();
  if (matches.empty) {
    const completed = await db.collection(CRAZYGAMES_IDENTITY_COLLECTION).where("lastDeletedUidHash", "==", uidHash).limit(2).get();
    const value = completed.size === 1 ? completed.docs[0].data() : undefined;
    const guard = await getJestAccountDeletionRef(db, identity.uid).get();
    if (value?.provider !== "crazygames" || value.gameId !== gameId || value.identityId !== completed.docs[0]?.id ||
        value.accountGeneration !== nextGeneration || value.status !== (exhausted ? "exhausted" : "active") ||
        value.lastDeletedUidHash !== uidHash || guard.data()?.cleanupComplete !== true) throw new Error("crazygames-deletion-unavailable");
    return nextGeneration;
  }
  if (matches.size !== 1) throw new Error("crazygames-identity-conflict");
  const ref = matches.docs[0].ref;
  const valid = (value: FirebaseFirestore.DocumentData | undefined) => value?.provider === "crazygames" &&
    value.gameId === gameId && value.identityId === ref.id && /^crazygames_[a-f0-9]{64}$/u.test(ref.id) &&
    value.uid === identity.uid && value.accountGeneration === identity.accountGeneration;
  await db.runTransaction(async transaction => {
    const value = (await transaction.get(ref)).data();
    if (!valid(value) || !["active", "deleting"].includes(value!.status)) throw new Error("crazygames-identity-conflict");
    if (value!.status === "active") transaction.update(ref, {status: "deleting", deletionStartedAt: admin.firestore.FieldValue.serverTimestamp()});
  });
  await deleteAccountForUser(identity.uid);
  await db.runTransaction(async transaction => {
    const [provider, guard] = await transaction.getAll(ref, getJestAccountDeletionRef(db, identity.uid));
    if (!valid(provider.data()) || provider.data()?.status !== "deleting" || guard.data()?.cleanupComplete !== true) {
      throw new Error("crazygames-deletion-incomplete");
    }
    transaction.update(ref, {uid: null, accountGeneration: nextGeneration, generationStartedAtMs: null,
      status: exhausted ? "exhausted" : "active", lastDeletedUidHash: uidHash,
      lastDeletedAt: admin.firestore.FieldValue.serverTimestamp(), deletionStartedAt: admin.firestore.FieldValue.delete()});
  });
  return nextGeneration;
}
