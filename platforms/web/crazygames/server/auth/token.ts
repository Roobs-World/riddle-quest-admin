import {createRemoteJWKSet, decodeProtectedHeader, jwtVerify} from "jose";
import {CRAZYGAMES_TOKEN_CLOCK_TOLERANCE_SECONDS} from "./config";
import {isCrazyGamesGameId} from "../../shared/auth/gameId";

const keys = createRemoteJWKSet(new URL("https://userportal.crazygames.com/.well-known/jwks.json"), {
  timeoutDuration: 5000, cooldownDuration: 30_000, cacheMaxAge: 600_000,
});
export const CRAZYGAMES_MAX_TOKEN_BYTES = 16_384;

/** Only a verified IN_GAME_AUTH assertion can identify a native signed-in player. */
export async function verifyCrazyGamesUserToken(token: string, gameId: string) {
  if (!isCrazyGamesGameId(gameId) || !token || Buffer.byteLength(token, "utf8") > CRAZYGAMES_MAX_TOKEN_BYTES || token.split(".").length !== 3) {
    throw new Error("invalid-crazygames-token");
  }
  const header = decodeProtectedHeader(token);
  if (header.alg !== "RS256" || header.kid !== "ingame-auth") throw new Error("invalid-crazygames-token");
  const {payload} = await jwtVerify(token, keys, {
    algorithms: ["RS256"], requiredClaims: ["iat", "exp", "userId", "gameId"], maxTokenAge: 3600,
    clockTolerance: CRAZYGAMES_TOKEN_CLOCK_TOLERANCE_SECONDS,
  });
  const now = Math.floor(Date.now() / 1000);
  if (payload.gameId !== gameId || typeof payload.userId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/u.test(payload.userId) ||
      !Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp) ||
      payload.iat! > now + CRAZYGAMES_TOKEN_CLOCK_TOLERANCE_SECONDS || payload.exp! <= now ||
      payload.exp! <= payload.iat! || payload.exp! - payload.iat! > 3600) {
    throw new Error("invalid-crazygames-token");
  }
  return {gameId, userId: payload.userId, issuedAtMs: payload.iat! * 1000, expiresAtMs: payload.exp! * 1000};
}
