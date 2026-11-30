import {defineSecret} from "firebase-functions/params";

export const discordBotToken = defineSecret("DISCORD_BOT_TOKEN");
export const discordClientSecret = defineSecret("DISCORD_CLIENT_SECRET");
export const discordUidSecret = defineSecret("DISCORD_UID_SECRET");
export const DISCORD_MAX_GENERATION = 1_000_000;
export const DISCORD_APP_CHECK_TTL_MS = 3_600_000;
export const snowflake = (value: unknown): value is string => typeof value === "string" && /^[0-9]{17,20}$/u.test(value);
export function discordApplicationId(): string {
  const value = process.env.DISCORD_APPLICATION_ID;
  if (!snowflake(value)) throw new Error("discord-not-configured");
  return value;
}
export function discordAuthConfiguration() {
  const applicationId = discordApplicationId();
  const firebaseAppId = process.env.DISCORD_FIREBASE_APP_ID ?? "";
  if (!/^1:[0-9]+:web:[a-f0-9]+$/iu.test(firebaseAppId)) throw new Error("discord-not-configured");
  return {applicationId, firebaseAppId, origin: `https://${applicationId}.discordsays.com`};
}
export function requireDiscordSecret(value: string): string {
  if (value.length < 32 || value.length > 1024) throw new Error("discord-not-configured");
  return value;
}
