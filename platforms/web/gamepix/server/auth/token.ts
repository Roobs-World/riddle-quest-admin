import {createRemoteJWKSet, decodeProtectedHeader, jwtVerify} from "jose";
import {GAMEPIX_GAME_ID, GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS} from "./config";

const keys = createRemoteJWKSet(new URL("https://auth.gamepix.com/.well-known/jwks.json"), {
  timeoutDuration: 5000, cooldownDuration: 30_000, cacheMaxAge: 600_000,
});
export const GAMEPIX_MAX_TOKEN_BYTES = 16_384;

/** Only verified claims select the game account; SDK display fields are never received. */
export async function verifyGamePixToken(token: string) {
  if (!token || Buffer.byteLength(token, "utf8") > GAMEPIX_MAX_TOKEN_BYTES || token.split(".").length !== 3) {
    throw new Error("invalid-gamepix-token");
  }
  const header = decodeProtectedHeader(token);
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid || header.kid.length > 256 ||
    header.jku !== undefined || header.jwk !== undefined || header.x5u !== undefined) throw new Error("invalid-gamepix-token");
  const {payload} = await jwtVerify(token, keys, {algorithms: ["RS256"],
    issuer: "https://auth.gamepix.com", audience: `gpx:game:${GAMEPIX_GAME_ID}`,
    requiredClaims: ["sub", "gid", "iat", "nbf", "exp", "jti"], maxTokenAge: 900,
    clockTolerance: GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS});
  const now = Math.floor(Date.now() / 1000);
  if (payload.gid !== GAMEPIX_GAME_ID || typeof payload.sub !== "string" || !/^[A-Za-z0-9_-]{1,128}$/u.test(payload.sub) ||
    typeof payload.jti !== "string" || !payload.jti || payload.jti.length > 256 ||
    !Number.isSafeInteger(payload.iat) || !Number.isSafeInteger(payload.exp) || !Number.isSafeInteger(payload.nbf) ||
    payload.iat! > now + GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS || payload.nbf! > now + GAMEPIX_TOKEN_CLOCK_TOLERANCE_SECONDS ||
    payload.exp! <= now || payload.exp! <= payload.iat! || payload.exp! - payload.iat! > 900) throw new Error("invalid-gamepix-token");
  return {gameId: GAMEPIX_GAME_ID, userId: payload.sub, issuedAtMs: payload.iat! * 1000};
}
