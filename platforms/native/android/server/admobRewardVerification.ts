import {createHash, verify as verifySignature} from "node:crypto";
import type {Firestore} from "firebase-admin/firestore";

/**
 * AdMob rewarded-ad server-side verification (SSV).
 *
 * Google calls our endpoint with a signed query string after a player earns a reward.
 * The only game value Google receives is a random nonce the Android app placed in
 * `custom_data`; no account identifier is sent. A verified nonce can later be claimed
 * once, by the authenticated player, for the riddle it was watched for.
 * See https://developers.google.com/admob/android/ssv
 */

/** Google's published ECDSA verifier keys. */
export const ADMOB_VERIFIER_KEYS_URL = "https://www.gstatic.com/admob/reward/verifier-keys.json";
/** Rewards older than this are not recorded (Google retries quickly; this bounds replay). */
export const REWARD_MAX_AGE_MS = 60 * 60 * 1000;
/** Allowed clock skew for a reward timestamp in the future. */
export const REWARD_MAX_SKEW_MS = 5 * 60 * 1000;
/** Verification records keep no personal data and are kept one week for support. */
export const REWARD_RECORD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
/** Collection of verified nonces, keyed by the nonce's SHA-256. */
export const REWARD_VERIFICATIONS = "admobRewardVerifications";
/** Same shape the native layer creates: `rv-` plus a SecureRandom UUID. */
export const REWARD_NONCE_PATTERN = /^rv-[A-Za-z0-9-]{20,80}$/;

export const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

/** Comma-separated numeric AdMob unit IDs (the part after `/`) whose rewards we accept. */
export function configuredRewardedUnits(raw = process.env.ADMOB_REWARDED_AD_UNIT_IDS ?? ""): ReadonlySet<string> {
  return new Set(raw.split(",").map(value => value.trim()).filter(value => /^[0-9]{6,20}$/.test(value)));
}

/** Parses Google's key document into keyId → PEM. Malformed entries are ignored. */
export function parseVerifierKeys(document: unknown): Map<string, string> {
  const keys = new Map<string, string>();
  const list = typeof document === "object" && document !== null && "keys" in document ? (document as {keys: unknown}).keys : null;
  if (!Array.isArray(list)) return keys;
  for (const entry of list) {
    if (typeof entry !== "object" || entry === null) continue;
    const {keyId, pem} = entry as {keyId?: unknown; pem?: unknown};
    if ((typeof keyId === "number" || typeof keyId === "string") && typeof pem === "string" && pem.includes("BEGIN PUBLIC KEY")) keys.set(String(keyId), pem);
  }
  return keys;
}

/**
 * Splits the raw query into the signed content and its signature. Google signs everything
 * before `&signature=`; `signature` and `key_id` are the final two parameters.
 */
export function splitSignedQuery(rawQuery: string): {message: string; signature: string; keyId: string} | null {
  const marker = rawQuery.lastIndexOf("&signature=");
  if (marker <= 0) return null;
  const tail = new URLSearchParams(rawQuery.slice(marker + 1));
  if ([...tail.keys()].some(key => key !== "signature" && key !== "key_id")) return null;
  const signature = tail.get("signature"), keyId = tail.get("key_id");
  if (!signature || !keyId || !/^[0-9]{1,20}$/.test(keyId) || !/^[A-Za-z0-9_-]+=*$/.test(signature)) return null;
  return {message: rawQuery.slice(0, marker), signature, keyId};
}

/** ECDSA P-256 / SHA-256 over the signed content; the signature is web-safe base64 DER. */
export function verifyQuerySignature(message: string, signature: string, pem: string): boolean {
  try {
    return verifySignature("sha256", Buffer.from(message, "utf8"), {key: pem, dsaEncoding: "der"}, Buffer.from(signature, "base64url"));
  } catch {
    return false;
  }
}

/** A signed callback that was checked against our configuration. */
export type RewardCallback =
  | Readonly<{kind: "invalid"}>
  | Readonly<{kind: "ignored"; reason: "unknown-unit" | "stale" | "no-nonce"}>
  | Readonly<{kind: "reward"; nonce: string; transactionId: string; adUnit: string; timestampMs: number}>;

/** Checks signature, freshness, ad unit and nonce. `invalid` means the request did not come from Google. */
export function checkRewardCallback(rawQuery: string, keys: ReadonlyMap<string, string>, units: ReadonlySet<string>, nowMs: number): RewardCallback {
  const signed = splitSignedQuery(rawQuery);
  const pem = signed ? keys.get(signed.keyId) : undefined;
  if (!signed || !pem || !verifyQuerySignature(signed.message, signed.signature, pem)) return {kind: "invalid"};
  const params = new URLSearchParams(signed.message);
  const adUnit = params.get("ad_unit") ?? "";
  const transactionId = params.get("transaction_id") ?? "";
  const timestampMs = Number(params.get("timestamp"));
  const nonce = params.get("custom_data") ?? "";
  if (!units.has(adUnit)) return {kind: "ignored", reason: "unknown-unit"};
  if (!Number.isSafeInteger(timestampMs) || nowMs - timestampMs > REWARD_MAX_AGE_MS || timestampMs - nowMs > REWARD_MAX_SKEW_MS) return {kind: "ignored", reason: "stale"};
  if (!REWARD_NONCE_PATTERN.test(nonce) || !/^[A-Za-z0-9_-]{1,128}$/.test(transactionId)) return {kind: "ignored", reason: "no-nonce"};
  return {kind: "reward", nonce, transactionId, adUnit, timestampMs};
}

/** Records a verified nonce once; Google retries are harmless. Stores no account data. */
export async function recordRewardVerification(firestore: Firestore, reward: Extract<RewardCallback, {kind: "reward"}>, nowMs: number): Promise<void> {
  const reference = firestore.collection(REWARD_VERIFICATIONS).doc(sha256(reward.nonce));
  try {
    await reference.create({
      transactionId: reward.transactionId,
      adUnit: reward.adUnit,
      rewardTimestampMs: reward.timestampMs,
      verifiedAtMs: nowMs,
      expireAt: new Date(nowMs + REWARD_RECORD_TTL_MS),
    });
  } catch (error) {
    // ALREADY_EXISTS: a retried callback for the same nonce.
    if ((error as {code?: unknown})?.code !== 6) throw error;
  }
}

/** Fetches Google's keys, caching them and refetching at most once a minute for an unknown key. */
export function createVerifierKeySource(load: () => Promise<unknown> = async () => {
  const response = await fetch(ADMOB_VERIFIER_KEYS_URL, {redirect: "error", signal: AbortSignal.timeout(5000)});
  if (!response.ok) throw new Error(`verifier-keys-${response.status}`);
  return response.json();
}, now: () => number = Date.now) {
  let keys = new Map<string, string>();
  let fetchedAt = -Infinity;
  return async (keyId: string | undefined): Promise<ReadonlyMap<string, string>> => {
    const stale = now() - fetchedAt > 12 * 60 * 60 * 1000;
    const missing = keyId !== undefined && !keys.has(keyId) && now() - fetchedAt > 60 * 1000;
    if (stale || missing) {
      const next = parseVerifierKeys(await load());
      if (next.size > 0) {keys = next; fetchedAt = now();}
    }
    return keys;
  };
}
