import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {CRAZYGAMES_IDENTITY_COLLECTION, crazyGamesFirebaseUid, crazyGamesIdentityId,
  readCrazyGamesIdentityRecord, assertCrazyGamesProfile, validCrazyGamesGeneration, type CrazyGamesIdentity} from "./identity";
import {createReservedCrazyGamesUser} from "./user";
import {CRAZYGAMES_TOKEN_CLOCK_TOLERANCE_SECONDS} from "./config";

export class CrazyGamesFreshTokenRequiredError extends Error {
  constructor() {super("fresh-identity-required");}
}

export async function provisionCrazyGamesIdentity(gameId: string, userId: string, uidSecret: string, issuedAtMs: number,
  db = admin.firestore()): Promise<CrazyGamesIdentity> {
  if (!Number.isSafeInteger(issuedAtMs) || issuedAtMs < 0) throw new Error("invalid-crazygames-token");
  const identityId = crazyGamesIdentityId(gameId, userId);
  const providerRef = db.collection(CRAZYGAMES_IDENTITY_COLLECTION).doc(identityId);
  return db.runTransaction(async transaction => {
    const provider = await transaction.get(providerRef);
    const data = provider.data();
    let generation = 1;
    let freshGeneration = !provider.exists;
    if (provider.exists) {
      if (data?.provider !== "crazygames" || data.gameId !== gameId || data.identityId !== identityId ||
          data.status !== "active" || !validCrazyGamesGeneration(data.accountGeneration)) throw new Error("crazygames-identity-unavailable");
      generation = data.accountGeneration;
      // The provider caches bearer assertions. Old-generation assertions cannot obtain a fresh UID,
      // even after another device has already provisioned that next generation.
      if (generation > 1) {
        const deletedAt = data.lastDeletedAt?.toMillis?.();
        if (!Number.isSafeInteger(deletedAt) || deletedAt < 0 || deletedAt > Date.now()) throw new Error("crazygames-identity-conflict");
        if (issuedAtMs <= deletedAt + CRAZYGAMES_TOKEN_CLOCK_TOLERANCE_SECONDS * 1000) {
          throw new CrazyGamesFreshTokenRequiredError();
        }
      }
      if (data.uid === null) {
        const priorUid = generation > 1 ? crazyGamesFirebaseUid(identityId, generation - 1, uidSecret) : "";
        const deletedAt = data.lastDeletedAt?.toMillis?.();
        if (!priorUid || data.lastDeletedUidHash !== createHash("sha256").update(priorUid).digest("hex") ||
            !Number.isSafeInteger(deletedAt) || deletedAt < 0 || deletedAt > Date.now() || data.generationStartedAtMs !== null) {
          throw new Error("crazygames-identity-conflict");
        }
        const priorDeletion = await transaction.get(getJestAccountDeletionRef(db, priorUid));
        if (priorDeletion.data()?.cleanupComplete !== true) throw new Error("crazygames-deletion-incomplete");
        freshGeneration = true;
      }
    }
    const uid = crazyGamesFirebaseUid(identityId, generation, uidSecret);
    const [profile, deletion] = await transaction.getAll(db.doc(`users/${uid}`), getJestAccountDeletionRef(db, uid));
    assertJestAccountActive(deletion);
    if (freshGeneration) {
      if (profile.exists) throw new Error("crazygames-identity-conflict");
      const identity = {identityId, gameId, uid, accountGeneration: generation, generationStartedAtMs: Date.now()};
      const record = {...identity, provider: "crazygames", status: "active"};
      if (provider.exists) transaction.update(providerRef, record);
      else transaction.create(providerRef, {...record, createdAt: admin.firestore.FieldValue.serverTimestamp()});
      transaction.create(profile.ref, createReservedCrazyGamesUser(transaction, db, identity));
      return identity;
    }
    const identity = readCrazyGamesIdentityRecord(data, identityId, gameId);
    if (identity.uid !== uid) throw new Error("crazygames-identity-conflict");
    assertCrazyGamesProfile(identity, profile.data());
    return identity;
  });
}
