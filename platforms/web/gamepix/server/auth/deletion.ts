import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {deleteAccountForUser} from "../../../../../firebase-functions/src/profile/accountDeletion/deleteAccountData";
import {getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {GAMEPIX_MAX_GENERATION, GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS, gamePixConfiguredGameId} from "./config";
import {GAMEPIX_IDENTITY_COLLECTION, gamePixIdentityId, gamePixFirebaseUid, isGamePixUid, validGamePixGeneration} from "./identity";

/** Fresh verified provider proof can recover only a deletion already fenced by that account. */
export async function resumeGamePixDeletion(proof: {gameId: string; userId: string; issuedAtMs: number}, secret: string): Promise<void> {
  const identityId = gamePixIdentityId(proof.gameId, proof.userId);
  const provider = (await admin.firestore().collection(GAMEPIX_IDENTITY_COLLECTION).doc(identityId).get()).data();
  if (provider?.provider !== "gamepix" || provider.gameId !== proof.gameId || provider.identityId !== identityId ||
    !validGamePixGeneration(provider.accountGeneration)) throw new Error("gamepix-deletion-unavailable");
  // A completed deletion needs no browser binding and must never provision a replacement account.
  if (provider.uid === null && provider.accountGeneration > 1 && ["active", "exhausted"].includes(provider.status)) {
    if (provider.status === "exhausted" && provider.accountGeneration !== GAMEPIX_MAX_GENERATION) throw new Error("gamepix-deletion-unavailable");
    const prior = gamePixFirebaseUid(identityId, provider.status === "exhausted" ? provider.accountGeneration : provider.accountGeneration - 1, secret);
    if (provider.lastDeletedUidHash !== createHash("sha256").update(prior).digest("hex") ||
      (await getJestAccountDeletionRef(admin.firestore(), prior).get()).data()?.cleanupComplete !== true) {
      throw new Error("gamepix-deletion-unavailable");
    }
    return;
  }
  const uid = gamePixFirebaseUid(identityId, provider.accountGeneration, secret);
  if (provider.status !== "deleting" || provider.uid !== uid ||
    provider.accountGeneration > 1 && (!Number.isSafeInteger(provider.lastDeletedAt?.toMillis?.()) ||
    proof.issuedAtMs <= provider.lastDeletedAt.toMillis() + GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS * 1000)) {
    throw new Error("gamepix-deletion-unavailable");
  }
  await deleteGamePixAccountGeneration({uid, accountGeneration: provider.accountGeneration});
}

/** A verified Firebase account may delete only its own server-bound generation. */
export async function deleteGamePixAccountGeneration(identity: {uid: string; accountGeneration: number}): Promise<number> {
  if (!isGamePixUid(identity.uid) || !validGamePixGeneration(identity.accountGeneration)) throw new Error("invalid-gamepix-deletion");
  const db = admin.firestore();
  const gameId = gamePixConfiguredGameId();
  const uidHash = createHash("sha256").update(identity.uid).digest("hex");
  const exhausted = identity.accountGeneration === GAMEPIX_MAX_GENERATION;
  const nextGeneration = exhausted ? identity.accountGeneration : identity.accountGeneration + 1;
  const matches = await db.collection(GAMEPIX_IDENTITY_COLLECTION).where("uid", "==", identity.uid).limit(2).get();
  if (matches.empty) {
    const completed = await db.collection(GAMEPIX_IDENTITY_COLLECTION).where("lastDeletedUidHash", "==", uidHash).limit(2).get();
    const value = completed.size === 1 ? completed.docs[0].data() : undefined;
    const guard = await getJestAccountDeletionRef(db, identity.uid).get();
    if (value?.provider !== "gamepix" || value.gameId !== gameId || value.identityId !== completed.docs[0]?.id ||
        value.accountGeneration !== nextGeneration || value.status !== (exhausted ? "exhausted" : "active") ||
        value.lastDeletedUidHash !== uidHash || guard.data()?.cleanupComplete !== true) throw new Error("gamepix-deletion-unavailable");
    return nextGeneration;
  }
  if (matches.size !== 1) throw new Error("gamepix-identity-conflict");
  const ref = matches.docs[0].ref;
  const valid = (value: FirebaseFirestore.DocumentData | undefined) => value?.provider === "gamepix" &&
    value.gameId === gameId && value.identityId === ref.id && /^gamepix_[a-f0-9]{64}$/u.test(ref.id) &&
    value.uid === identity.uid && value.accountGeneration === identity.accountGeneration;
  await db.runTransaction(async transaction => {
    const value = (await transaction.get(ref)).data();
    if (!valid(value) || !["active", "deleting"].includes(value!.status)) throw new Error("gamepix-identity-conflict");
    if (value!.status === "active") transaction.update(ref, {status: "deleting", deletionStartedAt: admin.firestore.FieldValue.serverTimestamp()});
  });
  await deleteAccountForUser(identity.uid);
  await db.runTransaction(async transaction => {
    const [provider, guard] = await transaction.getAll(ref, getJestAccountDeletionRef(db, identity.uid));
    if (!valid(provider.data()) || provider.data()?.status !== "deleting" || guard.data()?.cleanupComplete !== true) {
      throw new Error("gamepix-deletion-incomplete");
    }
    transaction.update(ref, {uid: null, accountGeneration: nextGeneration, generationStartedAtMs: null,
      status: exhausted ? "exhausted" : "active", lastDeletedUidHash: uidHash,
      lastDeletedAt: admin.firestore.FieldValue.serverTimestamp(), deletionStartedAt: admin.firestore.FieldValue.delete()});
  });
  return nextGeneration;
}
