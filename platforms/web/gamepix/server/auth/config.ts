import {defineSecret} from "firebase-functions/params";

export const GAMEPIX_GAME_ID = "1DE8SQ";
export const GAMEPIX_MAX_GENERATION = 1_000_000;
export const GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS = 30;
export const gamePixUidSecret = defineSecret("GAMEPIX_UID_SECRET");
export const isGamePixGameId = (value: unknown): value is string => value === GAMEPIX_GAME_ID;
export const gamePixConfiguredGameId = () => GAMEPIX_GAME_ID;

export function requireGamePixUidSecret(value: string): string {
  if (Buffer.byteLength(value, "utf8") < 32 || Buffer.byteLength(value, "utf8") > 1024) throw new Error("gamepix-not-configured");
  return value;
}

export function gamePixGatewayConfig() {
  if (process.env.GAMEPIX_HOSTED_ENABLED !== "true") throw new Error("gamepix-hosted-disabled");
  const values = (process.env.GAMEPIX_GAME_ORIGINS ?? "").split(",").map(value => value.trim());
  if (!values.length || values.length > 20) throw new Error("gamepix-not-configured");
  const origins = new Set(values.map(value => {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
      url.search || url.hash || url.origin !== value) throw new Error("gamepix-not-configured");
    return url.origin;
  }));
  return {gameId: GAMEPIX_GAME_ID, origins};
}
