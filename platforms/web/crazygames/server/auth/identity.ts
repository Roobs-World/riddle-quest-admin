import {createHash, createHmac} from "node:crypto";
import {isCrazyGamesGameId} from "../../shared/auth/gameId";
import {HttpsError} from "firebase-functions/v2/https";
import type {Firestore, Transaction} from "firebase-admin/firestore";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {CRAZYGAMES_MAX_GENERATION, crazyGamesConfiguredGameId, requireCrazyGamesUidSecret} from "./config";

export const CRAZYGAMES_IDENTITY_COLLECTION = "providerIdentities";
export const isCrazyGamesUid = (uid: string): boolean => /^crazygames_[a-f0-9]{40}$/u.test(uid);
export const validCrazyGamesGeneration = (generation: unknown): generation is number =>
  Number.isSafeInteger(generation) && (generation as number) >= 1 && (generation as number) <= CRAZYGAMES_MAX_GENERATION;

export function crazyGamesIdentityId(gameId: string, userId: string): string {
  if (!isCrazyGamesGameId(gameId) || !/^[A-Za-z0-9_-]{1,128}$/u.test(userId)) throw new Error("invalid-crazygames-identity");
  return `crazygames_${createHash("sha256").update(`${gameId}\0${userId}`).digest("hex")}`;
}

export function crazyGamesFirebaseUid(identityId: string, generation: number, secret: string): string {
  if (!/^crazygames_[a-f0-9]{64}$/u.test(identityId) || !validCrazyGamesGeneration(generation)) throw new Error("invalid-crazygames-identity");
  return `crazygames_${createHmac("sha256", requireCrazyGamesUidSecret(secret))
    .update(`riddle-quest-crazygames-uid-v1\0${identityId}\0${generation}`).digest("hex").slice(0, 40)}`;
}

export function assertCrazyGamesClaims(uid: string, claims: Record<string, unknown>): number {
  if (!isCrazyGamesUid(uid) || claims.provider !== "crazygames" || !validCrazyGamesGeneration(claims.accountGeneration)) {
    throw new HttpsError("permission-denied", "CrazyGames identity is invalid.");
  }
  return claims.accountGeneration;
}

export type CrazyGamesIdentity = {
  identityId: string; gameId: string; uid: string; accountGeneration: number; generationStartedAtMs: number;
};

export function readCrazyGamesIdentityRecord(value: FirebaseFirestore.DocumentData | undefined, identityId: string, gameId: string): CrazyGamesIdentity {
  if (!/^crazygames_[a-f0-9]{64}$/u.test(identityId) || value?.provider !== "crazygames" || value.gameId !== gameId ||
      value.identityId !== identityId || value.status !== "active" || typeof value.uid !== "string" || !isCrazyGamesUid(value.uid) ||
      !validCrazyGamesGeneration(value.accountGeneration) || !Number.isSafeInteger(value.generationStartedAtMs) ||
      value.generationStartedAtMs < 0 || value.generationStartedAtMs > Date.now()) throw new Error("crazygames-identity-unavailable");
  return {identityId, gameId, uid: value.uid, accountGeneration: value.accountGeneration, generationStartedAtMs: value.generationStartedAtMs};
}

export function assertCrazyGamesProfile(identity: CrazyGamesIdentity, profile: FirebaseFirestore.DocumentData | undefined): void {
  if (profile?.userId !== identity.uid || profile.crazyGamesIdentityId !== identity.identityId ||
      profile.crazyGamesGameId !== identity.gameId || profile.crazyGamesAccountGeneration !== identity.accountGeneration) {
    throw new Error("crazygames-profile-unavailable");
  }
}

/** Provider admission is derived from the canonical profile, never a client namespace claim. */
export function assertCrazyGamesRaceAccount(uid: string, profile: FirebaseFirestore.DocumentData | undefined): void {
  if (!isCrazyGamesUid(uid)) return;
  if (profile?.userId !== uid || profile.crazyGamesGameId !== crazyGamesConfiguredGameId() ||
      typeof profile.crazyGamesIdentityId !== "string" || !/^crazygames_[a-f0-9]{64}$/u.test(profile.crazyGamesIdentityId) ||
      !validCrazyGamesGeneration(profile.crazyGamesAccountGeneration)) {
    throw new HttpsError("permission-denied", "CrazyGames account is unavailable.");
  }
}

export async function readCrazyGamesIdentityForUid(transaction: Transaction, db: Firestore, uid: string, generation?: number) {
  if (!isCrazyGamesUid(uid)) throw new Error("invalid-crazygames-identity");
  const profile = await transaction.get(db.doc(`users/${uid}`));
  assertCrazyGamesRaceAccount(uid, profile.data());
  return readActiveCrazyGamesIdentity(transaction, db, {identityId: profile.data()!.crazyGamesIdentityId,
    gameId: crazyGamesConfiguredGameId(), uid, accountGeneration: generation});
}

/** Read-only transaction boundary shared by authentication, races and verified commerce. */
export async function readActiveCrazyGamesIdentity(transaction: Transaction, db: Firestore, input: {
  identityId: string; gameId: string; uid?: string; accountGeneration?: number;
}): Promise<CrazyGamesIdentity> {
  if (!/^crazygames_[a-f0-9]{64}$/u.test(input.identityId)) throw new Error("invalid-crazygames-identity");
  const provider = await transaction.get(db.collection(CRAZYGAMES_IDENTITY_COLLECTION).doc(input.identityId));
  const identity = readCrazyGamesIdentityRecord(provider.data(), input.identityId, input.gameId);
  if (input.uid !== undefined && input.uid !== identity.uid ||
      input.accountGeneration !== undefined && input.accountGeneration !== identity.accountGeneration) throw new Error("crazygames-account-changed");
  const [profile, deletion] = await transaction.getAll(db.doc(`users/${identity.uid}`), getJestAccountDeletionRef(db, identity.uid));
  assertJestAccountActive(deletion);
  assertCrazyGamesProfile(identity, profile.data());
  return identity;
}
