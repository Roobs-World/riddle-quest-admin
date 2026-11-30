import {createHmac} from "node:crypto";
import type {HttpsFunction, Request} from "firebase-functions/v2/https";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {gameJoltAuthConfig, requireGameJoltUidSecret} from "./config";


type Response = Parameters<HttpsFunction>[1];
export const GAMEJOLT_MAX_BODY_BYTES = 131_072;
const attempts = new Map<string, {count: number; resetsAt: number}>();

export function acceptGameJoltIdentityRequest(request: Request, response: Response): boolean {
  response.set("Cache-Control", "no-store");
  response.set("Referrer-Policy", "no-referrer");
  response.set("X-Content-Type-Options", "nosniff");
  response.set("Vary", "Origin");
  let config;
  try {config = gameJoltAuthConfig();} catch {response.status(503).json({error: "temporarily-unavailable"}); return false;}
  const origin = request.get("origin");
  if (!origin || !config.origins.has(origin)) {response.status(403).json({error: "forbidden-origin"}); return false;}
  response.set("Access-Control-Allow-Origin", origin);
  response.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.set("Access-Control-Allow-Headers", "Content-Type");
  response.set("Access-Control-Max-Age", "3600");
  if (request.method === "OPTIONS") {response.status(204).send(""); return false;}
  if (request.method !== "POST") {response.status(405).json({error: "method-not-allowed"}); return false;}
  if (!request.is("application/json")) {response.status(415).json({error: "unsupported-media-type"}); return false;}
  if (!request.rawBody || request.rawBody.byteLength > GAMEJOLT_MAX_BODY_BYTES) {
    response.status(413).json({error: "payload-too-large"}); return false;
  }
  const key = request.ip ?? "unknown";
  const now = Date.now();
  if (attempts.size >= 10_000) for (const [address, value] of attempts) if (value.resetsAt <= now) attempts.delete(address);
  const previous = attempts.get(key);
  if (key.length > 256 || previous && previous.resetsAt > now && previous.count >= 90 || !previous && attempts.size >= 10_000) {
    response.status(429).json({error: "rate-limited"}); return false;
  }
  attempts.set(key, previous && previous.resetsAt > now ? {...previous, count: previous.count + 1} : {count: 1, resetsAt: now + 60_000});
  return true;
}

/** Distributed quota is keyed by an irreversible, provider-separated address HMAC. */
export async function consumeGameJoltIdentityQuota(address: string, secret: string, db = admin.firestore()): Promise<boolean> {
  if (!address || Buffer.byteLength(address, "utf8") > 256) return false;
  const id = createHmac("sha256", requireGameJoltUidSecret(secret)).update(`gamejolt-identity-rate-v1\0${address}`).digest("hex");
  const ref = db.collection("gameJoltIdentityRateLimits").doc(id);
  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const value = snapshot.data();
    const now = Date.now();
    if (snapshot.exists && (!Number.isSafeInteger(value?.count) || value!.count < 1 || value!.count > 90 ||
        !Number.isSafeInteger(value?.resetsAtMs) || value!.resetsAtMs < 0 ||
        value?.expiresAt?.toMillis?.() !== value!.resetsAtMs + 86_400_000)) throw new Error("invalid-gamejolt-quota-record");
    if (snapshot.exists && value!.resetsAtMs > now) {
      if (value!.count >= 90) return false;
      transaction.update(ref, {count: value!.count + 1});
    } else {
      const resetsAtMs = now - now % 60_000 + 60_000;
      transaction.set(ref, {count: 1, resetsAtMs, expiresAt: admin.firestore.Timestamp.fromMillis(resetsAtMs + 86_400_000)});
    }
    return true;
  }, {maxAttempts: 12});
}
