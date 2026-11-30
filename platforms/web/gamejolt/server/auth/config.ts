import {defineSecret} from "firebase-functions/params";

export const gameJoltUidSecret = defineSecret("GAMEJOLT_UID_SECRET");
export const gameJoltPrivateKey = defineSecret("GAMEJOLT_PRIVATE_KEY");
export const GAMEJOLT_APP_CHECK_TTL_MS = 3_600_000;
export const GAMEJOLT_MAX_GENERATION = 1_000_000;
export const isGameJoltGameId = (value: string): boolean => /^[1-9][0-9]{0,11}$/u.test(value);

export function gameJoltConfiguredGameId(): string {
  const id = process.env.GAMEJOLT_GAME_ID ?? "";
  if (!isGameJoltGameId(id)) throw new Error("gamejolt-not-configured");
  return id;
}

export function requireGameJoltUidSecret(secret: string): string {
  if (Buffer.byteLength(secret, "utf8") < 32 || Buffer.byteLength(secret, "utf8") > 1024) throw new Error("gamejolt-not-configured");
  return secret;
}

export function gameJoltAuthConfig() {
  const gameId = gameJoltConfiguredGameId();
  const firebaseAppId = process.env.GAMEJOLT_FIREBASE_APP_ID ?? "";
  if (!/^1:[0-9]+:web:[a-f0-9]+$/iu.test(firebaseAppId)) throw new Error("gamejolt-not-configured");
  const values = (process.env.GAMEJOLT_GAME_ORIGINS ?? "").split(",").map(value => value.trim());
  if (!values.length || values.length > 20) throw new Error("gamejolt-not-configured");
  const origins = new Set(values.map(value => {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
        url.search || url.hash || url.origin !== value) throw new Error("gamejolt-not-configured");
    return url.origin;
  }));
  return {gameId, firebaseAppId, origins};
}
