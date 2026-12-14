import {createHmac} from "node:crypto";
import type {Request, HttpsFunction} from "firebase-functions/v2/https";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {discordAuthConfiguration} from "./config";

export function acceptDiscordRequest(request: Request, response: Parameters<HttpsFunction>[1], maxBytes: number): boolean {
  const {origin} = discordAuthConfiguration();
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("Vary", "Origin");
  if (request.get("Origin") !== origin) { response.status(403).json({error: "origin-denied"}); return false; }
  response.setHeader("Access-Control-Allow-Origin", origin);
  if (request.method === "OPTIONS") {
    response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    response.status(204).end(); return false;
  }
  if (request.method !== "POST" || !request.is("application/json") || request.rawBody.length > maxBytes) {
    response.status(400).json({error: "invalid-request"}); return false;
  }
  return true;
}
export async function consumeDiscordAuthQuota(ip: string, secret: string): Promise<boolean> {
  const db = admin.firestore(); const bucket = Math.floor(Date.now() / 300_000);
  const id = createHmac("sha256", secret).update(`${bucket}\0${ip}`).digest("hex");
  const ref = db.doc(`discordAuthorizationQuota/${id}`);
  return db.runTransaction(async transaction => {
    const previous = (await transaction.get(ref)).data()?.count ?? 0;
    if (!Number.isSafeInteger(previous) || previous >= 30) return false;
    transaction.set(ref, {count: previous + 1, expiresAt: new Date((bucket + 2) * 300_000)});
    return true;
  });
}
