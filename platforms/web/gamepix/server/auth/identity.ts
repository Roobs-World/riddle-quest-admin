import {createHash, createHmac} from "node:crypto";
import {isGamePixGameId} from "./config";
import {HttpsError} from "firebase-functions/v2/https";
import type {Firestore, Transaction} from "firebase-admin/firestore";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {GAMEPIX_MAX_GENERATION, gamePixConfiguredGameId, requireGamePixUidSecret} from "./config";

export const GAMEPIX_IDENTITY_COLLECTION = "providerIdentities";
export const isGamePixUid = (uid: string): boolean => /^gamepix_[a-f0-9]{40}$/u.test(uid);
export const validGamePixGeneration = (generation: unknown): generation is number =>
  Number.isSafeInteger(generation) && (generation as number) >= 1 && (generation as number) <= GAMEPIX_MAX_GENERATION;

export function gamePixIdentityId(gameId: string, userId: string): string {
  if (!isGamePixGameId(gameId) || !/^[A-Za-z0-9_-]{1,128}$/u.test(userId)) throw new Error("invalid-gamepix-identity");
  return `gamepix_${createHash("sha256").update(`${gameId}\0${userId}`).digest("hex")}`;
}

export function gamePixFirebaseUid(identityId: string, generation: number, secret: string): string {
  if (!/^gamepix_[a-f0-9]{64}$/u.test(identityId) || !validGamePixGeneration(generation)) throw new Error("invalid-gamepix-identity");
  return `gamepix_${createHmac("sha256", requireGamePixUidSecret(secret))
    .update(`riddle-quest-gamepix-uid-v1\0${identityId}\0${generation}`).digest("hex").slice(0, 40)}`;
}

export function assertGamePixClaims(uid: string, claims: Record<string, unknown>): number {
  if (!isGamePixUid(uid) || claims.provider !== "gamepix" || !validGamePixGeneration(claims.accountGeneration)) {
    throw new HttpsError("permission-denied", "GamePix identity is invalid.");
  }
  return claims.accountGeneration;
}

export type GamePixIdentity = {
  identityId: string; gameId: string; uid: string; accountGeneration: number; generationStartedAtMs: number;
};

export function readGamePixIdentityRecord(value: FirebaseFirestore.DocumentData | undefined, identityId: string, gameId: string): GamePixIdentity {
  if (!/^gamepix_[a-f0-9]{64}$/u.test(identityId) || value?.provider !== "gamepix" || value.gameId !== gameId ||
      value.identityId !== identityId || value.status !== "active" || typeof value.uid !== "string" || !isGamePixUid(value.uid) ||
      !validGamePixGeneration(value.accountGeneration) || !Number.isSafeInteger(value.generationStartedAtMs) ||
      value.generationStartedAtMs < 0 || value.generationStartedAtMs > Date.now()) throw new Error("gamepix-identity-unavailable");
  return {identityId, gameId, uid: value.uid, accountGeneration: value.accountGeneration, generationStartedAtMs: value.generationStartedAtMs};
}

export function assertGamePixProfile(identity: GamePixIdentity, profile: FirebaseFirestore.DocumentData | undefined): void {
  if (profile?.userId !== identity.uid || profile.gamePixIdentityId !== identity.identityId ||
      profile.gamePixGameId !== identity.gameId || profile.gamePixAccountGeneration !== identity.accountGeneration) {
    throw new Error("gamepix-profile-unavailable");
  }
}

/** Provider admission is derived from the canonical profile, never a client namespace claim. */
export function assertGamePixRaceAccount(uid: string, profile: FirebaseFirestore.DocumentData | undefined): void {
  if (!isGamePixUid(uid)) return;
  if (profile?.userId !== uid || profile.gamePixGameId !== gamePixConfiguredGameId() ||
      typeof profile.gamePixIdentityId !== "string" || !/^gamepix_[a-f0-9]{64}$/u.test(profile.gamePixIdentityId) ||
      !validGamePixGeneration(profile.gamePixAccountGeneration)) {
    throw new HttpsError("permission-denied", "GamePix account is unavailable.");
  }
}

export async function readGamePixIdentityForUid(transaction: Transaction, db: Firestore, uid: string, generation?: number) {
  if (!isGamePixUid(uid)) throw new Error("invalid-gamepix-identity");
  const profile = await transaction.get(db.doc(`users/${uid}`));
  assertGamePixRaceAccount(uid, profile.data());
  return readActiveGamePixIdentity(transaction, db, {identityId: profile.data()!.gamePixIdentityId,
    gameId: gamePixConfiguredGameId(), uid, accountGeneration: generation});
}

/** Read-only transaction boundary shared by authentication, races and verified commerce. */
export async function readActiveGamePixIdentity(transaction: Transaction, db: Firestore, input: {
  identityId: string; gameId: string; uid?: string; accountGeneration?: number;
}): Promise<GamePixIdentity> {
  if (!/^gamepix_[a-f0-9]{64}$/u.test(input.identityId)) throw new Error("invalid-gamepix-identity");
  const provider = await transaction.get(db.collection(GAMEPIX_IDENTITY_COLLECTION).doc(input.identityId));
  const identity = readGamePixIdentityRecord(provider.data(), input.identityId, input.gameId);
  if (input.uid !== undefined && input.uid !== identity.uid ||
      input.accountGeneration !== undefined && input.accountGeneration !== identity.accountGeneration) throw new Error("gamepix-account-changed");
  const [profile, deletion] = await transaction.getAll(db.doc(`users/${identity.uid}`), getJestAccountDeletionRef(db, identity.uid));
  assertJestAccountActive(deletion);
  assertGamePixProfile(identity, profile.data());
  return identity;
}
