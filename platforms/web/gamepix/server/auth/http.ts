import {createHmac} from "node:crypto";
import type {HttpsFunction, Request} from "firebase-functions/v2/https";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {gamePixGatewayConfig, requireGamePixUidSecret} from "./config";
import {GAMEPIX_MAX_TOKEN_BYTES} from "./token";

type Response = Parameters<HttpsFunction>[1];
const attempts = new Map<string, {count: number; resetsAt: number}>();
export function acceptGamePixRequest(request: Request, response: Response): boolean {
  response.set("Cache-Control", "no-store"); response.set("Referrer-Policy", "no-referrer");
  response.set("X-Content-Type-Options", "nosniff"); response.set("Vary", "Origin");
  let config;
  try {config = gamePixGatewayConfig();} catch {response.status(503).json({error: "hosted-unavailable"}); return false;}
  const origin = request.get("origin");
  if (!origin || !config.origins.has(origin)) {response.status(403).json({error: "forbidden-origin"}); return false;}
  response.set("Access-Control-Allow-Origin", origin); response.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  response.set("Access-Control-Allow-Headers", "Content-Type, Authorization"); response.set("Access-Control-Max-Age", "3600");
  if (request.method === "OPTIONS") {response.status(204).send(""); return false;}
  if (request.method !== "POST") {response.status(405).json({error: "method-not-allowed"}); return false;}
  if (!request.is("application/json")) {response.status(415).json({error: "unsupported-media-type"}); return false;}
  if (!request.rawBody || request.rawBody.byteLength > 80 * 1024) {response.status(413).json({error: "payload-too-large"}); return false;}
  const authorization = request.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ") || authorization.length > GAMEPIX_MAX_TOKEN_BYTES + 7) {
    response.status(401).json({error: "authentication-required"}); return false;
  }
  const key = request.ip ?? "unknown"; const now = Date.now();
  if (attempts.size >= 10_000) for (const [address, value] of attempts) if (value.resetsAt <= now) attempts.delete(address);
  const previous = attempts.get(key);
  if (key.length > 256 || previous && previous.resetsAt > now && previous.count >= 600 || !previous && attempts.size >= 10_000) {
    response.status(429).json({error: "rate-limited"}); return false;
  }
  attempts.set(key, previous && previous.resetsAt > now ? {...previous, count: previous.count + 1} : {count: 1, resetsAt: now + 60_000});
  return true;
}

/** Shared distributed budgets bound bootstrap abuse and authenticated gameplay polling. */
export async function consumeGamePixQuota(subject: string, scope: "bootstrap" | "gameplay", secret: string): Promise<boolean> {
  const db = admin.firestore();
  const id = createHmac("sha256", requireGamePixUidSecret(secret)).update(`gamepix-rate-v1\0${scope}\0${subject}`).digest("hex");
  const ref = db.collection("gamePixRateLimits").doc(id); const maximum = scope === "bootstrap" ? 30 : 600;
  return db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref); const value = snapshot.data(); const now = Date.now();
    if (snapshot.exists && (!Number.isSafeInteger(value?.count) || value!.count < 1 || value!.count > maximum ||
      !Number.isSafeInteger(value?.resetsAtMs) || value!.resetsAtMs < 0)) throw new Error("gamepix-quota-unavailable");
    if (snapshot.exists && value!.resetsAtMs > now) {
      if (value!.count >= maximum) return false;
      transaction.update(ref, {count: value!.count + 1});
    } else {
      const resetsAtMs = now - now % 60_000 + 60_000;
      transaction.set(ref, {count: 1, resetsAtMs, expiresAt: admin.firestore.Timestamp.fromMillis(resetsAtMs + 86_400_000)});
    }
    return true;
  }, {maxAttempts: 8});
}
