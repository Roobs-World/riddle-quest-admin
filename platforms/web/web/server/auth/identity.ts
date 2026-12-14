import {createHmac} from "node:crypto";
import {HttpsError} from "firebase-functions/v2/https";
import type {Firestore, Transaction} from "firebase-admin/firestore";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {WEB_MAX_GENERATION, requireWebSecret} from "./config";

export const WEB_IDENTITY_COLLECTION = "providerIdentities";
export const isWebUid = (uid: string): boolean => /^web_[a-f0-9]{40}$/u.test(uid);
export const validWebGeneration = (value: unknown): value is number => Number.isSafeInteger(value) &&
  (value as number) >= 1 && (value as number) <= WEB_MAX_GENERATION;
export function webIdentityId(subject: string): string {
  if (!/^[A-Za-z0-9_-]{1,255}$/u.test(subject)) throw new Error("invalid-web-identity");
  return `web_${createHmac("sha256", requireWebSecret()).update(`google-sub-v1\0${subject}`).digest("hex")}`;
}
export function webFirebaseUid(identityId: string, generation: number): string {
  if (!/^web_[a-f0-9]{64}$/u.test(identityId) || !validWebGeneration(generation)) throw new Error("invalid-web-identity");
  return `web_${createHmac("sha256", requireWebSecret()).update(`web-generation-v1\0${identityId}\0${generation}`).digest("hex").slice(0, 40)}`;
}
export function assertWebClaims(uid: string, claims: Record<string, unknown>): number {
  if (!isWebUid(uid) || claims.provider !== "web" || !validWebGeneration(claims.accountGeneration)) {
    throw new HttpsError("permission-denied", "Web identity is invalid.");
  }
  return claims.accountGeneration;
}
export type WebIdentity = {identityId: string; uid: string; accountGeneration: number; generationStartedAtMs: number};
export function readWebIdentityRecord(value: FirebaseFirestore.DocumentData | undefined, identityId: string): WebIdentity {
  if (!/^web_[a-f0-9]{64}$/u.test(identityId) || value?.provider !== "web" || value.identityId !== identityId ||
      value.status !== "active" || typeof value.uid !== "string" || !isWebUid(value.uid) ||
      !validWebGeneration(value.accountGeneration) || !Number.isSafeInteger(value.generationStartedAtMs) ||
      value.generationStartedAtMs < 0 || value.generationStartedAtMs > Date.now()) throw new Error("web-identity-unavailable");
  return {identityId, uid: value.uid, accountGeneration: value.accountGeneration, generationStartedAtMs: value.generationStartedAtMs};
}
export function assertWebRaceAccount(uid: string, profile: FirebaseFirestore.DocumentData | undefined): void {
  if (!isWebUid(uid)) return;
  if (profile?.userId !== uid || typeof profile.webIdentityId !== "string" || !/^web_[a-f0-9]{64}$/u.test(profile.webIdentityId) ||
      !validWebGeneration(profile.webAccountGeneration)) throw new HttpsError("permission-denied", "Web account is unavailable.");
}
export async function readActiveWebIdentity(transaction: Transaction, db: Firestore, uid: string, generation?: number): Promise<WebIdentity> {
  if (!isWebUid(uid)) throw new Error("invalid-web-identity");
  const profile = await transaction.get(db.doc(`users/${uid}`));
  assertWebRaceAccount(uid, profile.data());
  const [provider, deletion] = await transaction.getAll(db.collection(WEB_IDENTITY_COLLECTION).doc(profile.data()!.webIdentityId),
    getJestAccountDeletionRef(db, uid));
  assertJestAccountActive(deletion);
  const identity = readWebIdentityRecord(provider.data(), provider.id);
  if (identity.uid !== uid || identity.accountGeneration !== profile.data()!.webAccountGeneration ||
      generation !== undefined && generation !== identity.accountGeneration) throw new Error("web-account-changed");
  return identity;
}
