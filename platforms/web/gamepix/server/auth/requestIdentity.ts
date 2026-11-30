import {createHmac, timingSafeEqual} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS, requireGamePixUidSecret} from "./config";
import {GAMEPIX_IDENTITY_COLLECTION, gamePixIdentityId, readActiveGamePixIdentity, type GamePixIdentity} from "./identity";

export const gamePixAccountBinding = (identity: GamePixIdentity, secret: string) => createHmac("sha256", requireGamePixUidSecret(secret))
  .update(`gamepix-account-binding-v1\0${identity.identityId}\0${identity.accountGeneration}`).digest("hex");

/** The browser binding is a precondition only; verified provider claims select the identity. */
export async function readGamePixRequestIdentity(proof: {gameId: string; userId: string; issuedAtMs: number},
  expected: {generation: number; binding: string}, secret: string, allowDeleting = false): Promise<GamePixIdentity> {
  const db = admin.firestore();
  const identityId = gamePixIdentityId(proof.gameId, proof.userId);
  return db.runTransaction(async transaction => {
    const provider = (await transaction.get(db.collection(GAMEPIX_IDENTITY_COLLECTION).doc(identityId))).data();
    if (provider?.accountGeneration !== expected.generation ||
      provider.accountGeneration > 1 && (!Number.isSafeInteger(provider.lastDeletedAt?.toMillis?.()) ||
      proof.issuedAtMs <= provider.lastDeletedAt.toMillis() + GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS * 1000)) {
      throw new Error("gamepix-account-changed");
    }
    const identity = allowDeleting && provider.status === "deleting" && typeof provider.uid === "string" &&
      /^gamepix_[a-f0-9]{40}$/u.test(provider.uid) && provider.provider === "gamepix" && provider.gameId === proof.gameId &&
      provider.identityId === identityId && Number.isSafeInteger(provider.generationStartedAtMs)
      ? {identityId, gameId: proof.gameId, uid: provider.uid, accountGeneration: expected.generation,
        generationStartedAtMs: provider.generationStartedAtMs as number}
      : await readActiveGamePixIdentity(transaction, db, {identityId, gameId: proof.gameId, accountGeneration: expected.generation});
    const binding = gamePixAccountBinding(identity, secret);
    if (!/^[a-f0-9]{64}$/u.test(expected.binding) || !timingSafeEqual(Buffer.from(binding), Buffer.from(expected.binding))) {
      throw new Error("gamepix-account-changed");
    }
    return identity;
  });
}
