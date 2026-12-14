import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {GAMEPIX_IDENTITY_COLLECTION, gamePixFirebaseUid, gamePixIdentityId,
  readGamePixIdentityRecord, assertGamePixProfile, validGamePixGeneration, type GamePixIdentity} from "./identity";
import {createReservedGamePixUser} from "./user";
import {GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS} from "./config";

export class GamePixFreshTokenRequiredError extends Error {
  constructor() {super("fresh-identity-required");}
}

export async function provisionGamePixIdentity(gameId: string, userId: string, uidSecret: string, issuedAtMs: number, recreate = false,
  db = admin.firestore()): Promise<GamePixIdentity> {
  if (!Number.isSafeInteger(issuedAtMs) || issuedAtMs < 0) throw new Error("invalid-gamepix-token");
  const identityId = gamePixIdentityId(gameId, userId);
  const providerRef = db.collection(GAMEPIX_IDENTITY_COLLECTION).doc(identityId);
  return db.runTransaction(async transaction => {
    const provider = await transaction.get(providerRef);
    const data = provider.data();
    let generation = 1;
    let freshGeneration = !provider.exists;
    if (provider.exists) {
      if (data?.provider === "gamepix" && data.gameId === gameId && data.identityId === identityId && data.status === "deleting") {
        throw new Error("gamepix-deletion-pending");
      }
      if (data?.provider !== "gamepix" || data.gameId !== gameId || data.identityId !== identityId ||
          data.status !== "active" || !validGamePixGeneration(data.accountGeneration)) throw new Error("gamepix-identity-unavailable");
      generation = data.accountGeneration;
      // The provider caches bearer assertions. Old-generation assertions cannot obtain a fresh UID,
      // even after another device has already provisioned that next generation.
      if (generation > 1) {
        const deletedAt = data.lastDeletedAt?.toMillis?.();
        if (!Number.isSafeInteger(deletedAt) || deletedAt < 0 || deletedAt > Date.now()) throw new Error("gamepix-identity-conflict");
        if (issuedAtMs <= deletedAt + GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS * 1000) {
          throw new GamePixFreshTokenRequiredError();
        }
      }
      if (data.uid === null) {
        if (!recreate) throw new Error("gamepix-recreation-required");
        const priorUid = generation > 1 ? gamePixFirebaseUid(identityId, generation - 1, uidSecret) : "";
        const deletedAt = data.lastDeletedAt?.toMillis?.();
        if (!priorUid || data.lastDeletedUidHash !== createHash("sha256").update(priorUid).digest("hex") ||
            !Number.isSafeInteger(deletedAt) || deletedAt < 0 || deletedAt > Date.now() || data.generationStartedAtMs !== null) {
          throw new Error("gamepix-identity-conflict");
        }
        const priorDeletion = await transaction.get(getJestAccountDeletionRef(db, priorUid));
        if (priorDeletion.data()?.cleanupComplete !== true) throw new Error("gamepix-deletion-incomplete");
        freshGeneration = true;
      }
    }
    const uid = gamePixFirebaseUid(identityId, generation, uidSecret);
    const [profile, deletion] = await transaction.getAll(db.doc(`users/${uid}`), getJestAccountDeletionRef(db, uid));
    assertJestAccountActive(deletion);
    if (freshGeneration) {
      if (profile.exists) throw new Error("gamepix-identity-conflict");
      const identity = {identityId, gameId, uid, accountGeneration: generation, generationStartedAtMs: Date.now()};
      const record = {...identity, provider: "gamepix", status: "active"};
      if (provider.exists) transaction.update(providerRef, record);
      else transaction.create(providerRef, {...record, createdAt: admin.firestore.FieldValue.serverTimestamp()});
      transaction.create(profile.ref, createReservedGamePixUser(transaction, db, identity));
      return identity;
    }
    const identity = readGamePixIdentityRecord(data, identityId, gameId);
    if (identity.uid !== uid) throw new Error("gamepix-identity-conflict");
    assertGamePixProfile(identity, profile.data());
    return identity;
  });
}
