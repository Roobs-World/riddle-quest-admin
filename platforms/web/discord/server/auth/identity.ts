import {createHash, createHmac} from "node:crypto";
import {HttpsError} from "firebase-functions/v2/https";
import type {Firestore, Transaction} from "firebase-admin/firestore";
import {assertJestAccountActive, getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {DISCORD_MAX_GENERATION, discordApplicationId, requireDiscordSecret, snowflake} from "./config";

export const DISCORD_IDENTITIES = "providerIdentities";
export const isDiscordUid = (uid: string): boolean => /^discord_[a-f0-9]{40}$/u.test(uid);
export const validDiscordGeneration = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 1 && (value as number) <= DISCORD_MAX_GENERATION;
export type DiscordIdentity = {uid: string; identityId: string; applicationId: string; discordUserId: string; accountGeneration: number; generationStartedAtMs: number};
export function discordIdentityId(applicationId: string, userId: string): string {
  if (!snowflake(applicationId) || !snowflake(userId)) throw new Error("discord-invalid-identity");
  return `discord_${createHash("sha256").update(`${applicationId}\0${userId}`).digest("hex")}`;
}
export function discordFirebaseUid(identityId: string, generation: number, secret: string): string {
  if (!/^discord_[a-f0-9]{64}$/u.test(identityId) || !validDiscordGeneration(generation)) throw new Error("discord-invalid-identity");
  return `discord_${createHmac("sha256", requireDiscordSecret(secret)).update(`riddle-quest-discord-v1\0${identityId}\0${generation}`).digest("hex").slice(0, 40)}`;
}
export function assertDiscordClaims(uid: string, claims: Record<string, unknown>): number {
  if (!isDiscordUid(uid) || claims.provider !== "discord" || !validDiscordGeneration(claims.accountGeneration)) throw new HttpsError("permission-denied", "Discord account is unavailable.");
  return claims.accountGeneration;
}
export async function readDiscordIdentityForUid(transaction: Transaction, db: Firestore, uid: string, generation?: number): Promise<DiscordIdentity> {
  if (!isDiscordUid(uid)) throw new Error("discord-invalid-identity");
  const profile = await transaction.get(db.doc(`users/${uid}`));
  const identityId = profile.data()?.discordIdentityId;
  if (typeof identityId !== "string" || !/^discord_[a-f0-9]{64}$/u.test(identityId)) throw new Error("discord-identity-unavailable");
  const [provider, deletion] = await transaction.getAll(db.collection(DISCORD_IDENTITIES).doc(identityId), getJestAccountDeletionRef(db, uid));
  assertJestAccountActive(deletion);
  const value = provider.data(); const applicationId = discordApplicationId();
  if (value?.provider !== "discord" || value.status !== "active" || value.identityId !== identityId || value.uid !== uid ||
      value.applicationId !== applicationId || !snowflake(value.discordUserId) || discordIdentityId(applicationId, value.discordUserId) !== identityId ||
      !validDiscordGeneration(value.accountGeneration) || generation !== undefined && value.accountGeneration !== generation ||
      !Number.isSafeInteger(value.generationStartedAtMs) || value.generationStartedAtMs < 0 || value.generationStartedAtMs > Date.now() ||
      profile.data()?.userId !== uid || profile.data()?.discordApplicationId !== applicationId || profile.data()?.discordAccountGeneration !== value.accountGeneration) throw new Error("discord-identity-unavailable");
  return {uid, identityId, applicationId, discordUserId: value.discordUserId, accountGeneration: value.accountGeneration, generationStartedAtMs: value.generationStartedAtMs};
}
