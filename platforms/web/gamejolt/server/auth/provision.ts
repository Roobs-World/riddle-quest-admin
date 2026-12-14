import {createHash} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {GAMEJOLT_IDENTITY_COLLECTION, gameJoltFirebaseUid, gameJoltIdentityId,
  readGameJoltIdentityRecord, assertGameJoltProfile, validGameJoltGeneration, type GameJoltIdentity} from "./identity";
import {createReservedGameJoltUser} from "./user";
import {gameJoltTokenFingerprint} from "./proof";

export class GameJoltRecreationRequired extends Error {
  constructor() {super("rotated-token-and-recreation-required");}
}

export const gameJoltVerificationEpoch = (snapshot: FirebaseFirestore.DocumentSnapshot): string => snapshot.exists
  ? `${snapshot.updateTime!.seconds}:${snapshot.updateTime!.nanoseconds}` : "absent";

export async function readGameJoltVerificationEpoch(gameId: string, userId: string, db = admin.firestore()) {
  return gameJoltVerificationEpoch(await db.collection(GAMEJOLT_IDENTITY_COLLECTION).doc(gameJoltIdentityId(gameId, userId)).get());
}

export async function provisionGameJoltIdentity(gameId: string, userId: string, secret: string, token: string,
  recreate: boolean, verifiedEpoch: string, db = admin.firestore()): Promise<GameJoltIdentity> {
  const identityId = gameJoltIdentityId(gameId, userId);
  const providerRef = db.collection(GAMEJOLT_IDENTITY_COLLECTION).doc(identityId);
  return db.runTransaction(async transaction => {
    const provider = await transaction.get(providerRef);
    if (gameJoltVerificationEpoch(provider) !== verifiedEpoch) throw new Error("gamejolt-verification-epoch-changed");
    const data = provider.data();
    let generation = 1;
    let fresh = !provider.exists;
    if (provider.exists) {
      if (data?.provider !== "gamejolt" || data.gameId !== gameId || data.identityId !== identityId ||
          data.status !== "active" || !validGameJoltGeneration(data.accountGeneration)) throw new Error("gamejolt-identity-unavailable");
      generation = data.accountGeneration;
      if (generation > 1 && (typeof data.lastDeletedTokenFingerprint !== "string" ||
          data.lastDeletedTokenFingerprint === gameJoltTokenFingerprint(identityId, generation - 1, token, secret))) {
        throw new GameJoltRecreationRequired();
      }
      if (data.uid === null) {
        if (!recreate) throw new GameJoltRecreationRequired();
        const priorUid = generation > 1 ? gameJoltFirebaseUid(identityId, generation - 1, secret) : "";
        if (!priorUid || data.lastDeletedUidHash !== createHash("sha256").update(priorUid).digest("hex") ||
            data.generationStartedAtMs !== null) throw new Error("gamejolt-identity-conflict");
        if ((await transaction.get(getJestAccountDeletionRef(db, priorUid))).data()?.cleanupComplete !== true) {
          throw new Error("gamejolt-deletion-incomplete");
        }
        fresh = true;
      }
    }
    const uid = gameJoltFirebaseUid(identityId, generation, secret);
    const [profile, deletion] = await transaction.getAll(db.doc(`users/${uid}`), getJestAccountDeletionRef(db, uid));
    assertJestAccountActive(deletion);
    const tokenFingerprint = gameJoltTokenFingerprint(identityId, generation, token, secret);
    if (fresh) {
      if (profile.exists) throw new Error("gamejolt-identity-conflict");
      const identity = {identityId, gameId, uid, accountGeneration: generation, generationStartedAtMs: Date.now()};
      const record = {...identity, tokenFingerprint, nativeCleanupComplete: false, provider: "gamejolt", status: "active"};
      if (provider.exists) transaction.update(providerRef, record);
      else transaction.create(providerRef, {...record, createdAt: admin.firestore.FieldValue.serverTimestamp()});
      transaction.create(profile.ref, createReservedGameJoltUser(transaction, db, identity));
      return identity;
    }
    const identity = readGameJoltIdentityRecord(data, identityId, gameId);
    if (identity.uid !== uid) throw new Error("gamejolt-identity-conflict");
    assertGameJoltProfile(identity, profile.data());
    transaction.update(providerRef, {tokenFingerprint});
    return identity;
  });
}
