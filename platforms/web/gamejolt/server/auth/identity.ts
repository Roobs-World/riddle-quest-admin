import {createHash, createHmac} from "node:crypto";
import {isGameJoltGameId} from "./config";
import {HttpsError} from "firebase-functions/v2/https";
import type {Firestore, Transaction} from "firebase-admin/firestore";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {GAMEJOLT_MAX_GENERATION, gameJoltConfiguredGameId, requireGameJoltUidSecret} from "./config";

export const GAMEJOLT_IDENTITY_COLLECTION = "providerIdentities";
export const isGameJoltUid = (uid: string): boolean => /^gamejolt_[a-f0-9]{40}$/u.test(uid);
export const validGameJoltGeneration = (generation: unknown): generation is number =>
  Number.isSafeInteger(generation) && (generation as number) >= 1 && (generation as number) <= GAMEJOLT_MAX_GENERATION;

export function gameJoltIdentityId(gameId: string, userId: string): string {
  if (!isGameJoltGameId(gameId) || !/^[A-Za-z0-9_-]{1,128}$/u.test(userId)) throw new Error("invalid-gamejolt-identity");
  return `gamejolt_${createHash("sha256").update(`${gameId}\0${userId}`).digest("hex")}`;
}

export function gameJoltFirebaseUid(identityId: string, generation: number, secret: string): string {
  if (!/^gamejolt_[a-f0-9]{64}$/u.test(identityId) || !validGameJoltGeneration(generation)) throw new Error("invalid-gamejolt-identity");
  return `gamejolt_${createHmac("sha256", requireGameJoltUidSecret(secret))
    .update(`riddle-quest-gamejolt-uid-v1\0${identityId}\0${generation}`).digest("hex").slice(0, 40)}`;
}

export function assertGameJoltClaims(uid: string, claims: Record<string, unknown>): number {
  if (!isGameJoltUid(uid) || claims.provider !== "gamejolt" || !validGameJoltGeneration(claims.accountGeneration)) {
    throw new HttpsError("permission-denied", "GameJolt identity is invalid.");
  }
  return claims.accountGeneration;
}

export type GameJoltIdentity = {
  identityId: string; gameId: string; uid: string; accountGeneration: number; generationStartedAtMs: number;
};

export function readGameJoltIdentityRecord(value: FirebaseFirestore.DocumentData | undefined, identityId: string, gameId: string): GameJoltIdentity {
  if (!/^gamejolt_[a-f0-9]{64}$/u.test(identityId) || value?.provider !== "gamejolt" || value.gameId !== gameId ||
      value.identityId !== identityId || value.status !== "active" || typeof value.uid !== "string" || !isGameJoltUid(value.uid) ||
      !validGameJoltGeneration(value.accountGeneration) || !Number.isSafeInteger(value.generationStartedAtMs) ||
      value.generationStartedAtMs < 0 || value.generationStartedAtMs > Date.now()) throw new Error("gamejolt-identity-unavailable");
  return {identityId, gameId, uid: value.uid, accountGeneration: value.accountGeneration, generationStartedAtMs: value.generationStartedAtMs};
}

export function assertGameJoltProfile(identity: GameJoltIdentity, profile: FirebaseFirestore.DocumentData | undefined): void {
  if (profile?.userId !== identity.uid || profile.gameJoltIdentityId !== identity.identityId ||
      profile.gameJoltGameId !== identity.gameId || profile.gameJoltAccountGeneration !== identity.accountGeneration) {
    throw new Error("gamejolt-profile-unavailable");
  }
}

/** Provider admission is derived from the canonical profile, never a client namespace claim. */
export function assertGameJoltRaceAccount(uid: string, profile: FirebaseFirestore.DocumentData | undefined): void {
  if (!isGameJoltUid(uid)) return;
  if (profile?.userId !== uid || profile.gameJoltGameId !== gameJoltConfiguredGameId() ||
      typeof profile.gameJoltIdentityId !== "string" || !/^gamejolt_[a-f0-9]{64}$/u.test(profile.gameJoltIdentityId) ||
      !validGameJoltGeneration(profile.gameJoltAccountGeneration)) {
    throw new HttpsError("permission-denied", "GameJolt account is unavailable.");
  }
}

export async function readGameJoltIdentityForUid(transaction: Transaction, db: Firestore, uid: string, generation?: number) {
  if (!isGameJoltUid(uid)) throw new Error("invalid-gamejolt-identity");
  const profile = await transaction.get(db.doc(`users/${uid}`));
  assertGameJoltRaceAccount(uid, profile.data());
  return readActiveGameJoltIdentity(transaction, db, {identityId: profile.data()!.gameJoltIdentityId,
    gameId: gameJoltConfiguredGameId(), uid, accountGeneration: generation});
}

/** Read-only transaction boundary shared by authentication, races and verified commerce. */
export async function readActiveGameJoltIdentity(transaction: Transaction, db: Firestore, input: {
  identityId: string; gameId: string; uid?: string; accountGeneration?: number;
}): Promise<GameJoltIdentity> {
  if (!/^gamejolt_[a-f0-9]{64}$/u.test(input.identityId)) throw new Error("invalid-gamejolt-identity");
  const provider = await transaction.get(db.collection(GAMEJOLT_IDENTITY_COLLECTION).doc(input.identityId));
  const identity = readGameJoltIdentityRecord(provider.data(), input.identityId, input.gameId);
  if (input.uid !== undefined && input.uid !== identity.uid ||
      input.accountGeneration !== undefined && input.accountGeneration !== identity.accountGeneration) throw new Error("gamejolt-account-changed");
  const [profile, deletion] = await transaction.getAll(db.doc(`users/${identity.uid}`), getJestAccountDeletionRef(db, identity.uid));
  assertJestAccountActive(deletion);
  assertGameJoltProfile(identity, profile.data());
  return identity;
}
