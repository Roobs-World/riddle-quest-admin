import {defineSecret} from "firebase-functions/params";
import {isCrazyGamesGameId} from "../../shared/auth/gameId";

export const crazyGamesUidSecret = defineSecret("CRAZYGAMES_UID_SECRET");
export const CRAZYGAMES_APP_CHECK_TTL_MS = 3_600_000;
export const CRAZYGAMES_MAX_GENERATION = 1_000_000;
export const CRAZYGAMES_TOKEN_CLOCK_TOLERANCE_SECONDS = 30;

export function crazyGamesConfiguredGameId(): string {
  const gameId = process.env.CRAZYGAMES_GAME_ID ?? "";
  if (!isCrazyGamesGameId(gameId)) throw new Error("crazygames-auth-not-configured");
  return gameId;
}

export function crazyGamesAuthConfig() {
  const gameId = crazyGamesConfiguredGameId();
  const firebaseAppId = process.env.CRAZYGAMES_FIREBASE_APP_ID ?? "";
  if (!/^1:[0-9]+:web:[a-f0-9]+$/iu.test(firebaseAppId)) throw new Error("crazygames-auth-not-configured");
  const values = (process.env.CRAZYGAMES_GAME_ORIGINS ?? "").split(",").map(value => value.trim());
  if (!values.length || values.length > 20) throw new Error("crazygames-auth-not-configured");
  const origins = new Set(values.map(value => {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
        url.search || url.hash || url.origin !== value) throw new Error("crazygames-auth-not-configured");
    return url.origin;
  }));
  return {gameId, firebaseAppId, origins};
}

export function requireCrazyGamesUidSecret(secret: string): string {
  if (Buffer.byteLength(secret, "utf8") < 32 || Buffer.byteLength(secret, "utf8") > 1024) {
    throw new Error("crazygames-auth-not-configured");
  }
  return secret;
}
