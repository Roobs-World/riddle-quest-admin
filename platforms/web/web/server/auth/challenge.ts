import {createHash, randomBytes} from "node:crypto";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {webAuthConfig} from "./config";

export const WEB_CHALLENGE_COLLECTION = "webIdentityChallenges";
export const webNonceHash = (value: string): string => createHash("sha256").update(value).digest("hex");
export async function createWebChallenge(origin: string, recreate: boolean, purpose: "signin" | "delete") {
  const id = randomBytes(24).toString("hex");
  const nonce = randomBytes(32).toString("base64url");
  const createdAtMs = Date.now();
  await admin.firestore().collection(WEB_CHALLENGE_COLLECTION).doc(id).create({origin, recreate, purpose,
    nonceHash: webNonceHash(nonce), createdAtMs, expiresAtMs: createdAtMs + 300_000,
    expiresAt: admin.firestore.Timestamp.fromMillis(createdAtMs + 300_000)});
  return {challengeId: id, nonce, expiresAtMs: createdAtMs + 300_000};
}
let verificationKeys: ReturnType<typeof import("jose").createRemoteJWKSet> | undefined;
export async function verifyWebGoogleCredential(credential: unknown) {
  if (typeof credential !== "string" || credential.length < 100 || credential.length > 16_384) throw new Error("invalid-google-proof");
  const {createRemoteJWKSet, jwtVerify} = await import("jose");
  verificationKeys ??= createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"), {timeoutDuration: 8_000});
  const {payload} = await jwtVerify(credential, verificationKeys, {audience: webAuthConfig().clientId,
    issuer: ["accounts.google.com", "https://accounts.google.com"], algorithms: ["RS256"], maxTokenAge: "5m"});
  if (typeof payload.sub !== "string" || !/^[A-Za-z0-9_-]{1,255}$/u.test(payload.sub) || payload.email_verified !== true ||
      typeof payload.nonce !== "string" || !/^[A-Za-z0-9_-]{43}$/u.test(payload.nonce)) throw new Error("invalid-google-proof");
  return {subject: payload.sub, nonceHash: webNonceHash(payload.nonce)};
}
