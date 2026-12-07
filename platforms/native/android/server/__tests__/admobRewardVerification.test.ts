import {describe, expect, it, jest} from "@jest/globals";
import {generateKeyPairSync, sign} from "node:crypto";
import type {Firestore} from "firebase-admin/firestore";
import {
  REWARD_MAX_AGE_MS,
  checkRewardCallback,
  configuredRewardedUnits,
  createVerifierKeySource,
  parseVerifierKeys,
  recordRewardVerification,
  splitSignedQuery,
} from "../admobRewardVerification";

const NOW = Date.parse("2026-12-07T12:00:00Z");
const NONCE = "rv-3f1c2a9e-7b4d-4c1a-9e2f-0123456789ab";
const UNIT = "5224354917";
const {privateKey, publicKey} = generateKeyPairSync("ec", {namedCurve: "prime256v1"});
const pem = publicKey.export({type: "spki", format: "pem"}).toString();
const keys = new Map([["3335741209", pem]]);
const units = new Set([UNIT]);

/** Builds a callback query the way Google does: signed content, then signature and key_id. */
function signedQuery(overrides: Record<string, string> = {}, keyId = "3335741209", signer = privateKey) {
  const params = new URLSearchParams({
    ad_network: "5450213213286189855", ad_unit: UNIT, custom_data: NONCE, reward_amount: "1", reward_item: "continue",
    timestamp: String(NOW - 1000), transaction_id: "123456789abcdef", user_id: "", ...overrides,
  });
  const message = params.toString();
  const signature = sign("sha256", Buffer.from(message), {key: signer, dsaEncoding: "der"}).toString("base64url");
  return `${message}&signature=${signature}&key_id=${keyId}`;
}

describe("AdMob server-side verification callback", () => {
  it("accepts a correctly signed, fresh reward for our unit and returns only the nonce", () => {
    expect(checkRewardCallback(signedQuery(), keys, units, NOW)).toEqual({kind: "reward", nonce: NONCE, transactionId: "123456789abcdef", adUnit: UNIT, timestampMs: NOW - 1000});
  });
  it("rejects a tampered query, an unknown key and a foreign signer as not from Google", () => {
    const tampered = signedQuery().replace(`custom_data=${NONCE}`, "custom_data=rv-ffffffff-ffff-ffff-ffff-ffffffffffff");
    expect(checkRewardCallback(tampered, keys, units, NOW)).toEqual({kind: "invalid"});
    expect(checkRewardCallback(signedQuery({}, "999"), keys, units, NOW)).toEqual({kind: "invalid"});
    const other = generateKeyPairSync("ec", {namedCurve: "prime256v1"}).privateKey;
    expect(checkRewardCallback(signedQuery({}, "3335741209", other), keys, units, NOW)).toEqual({kind: "invalid"});
    expect(checkRewardCallback("ad_unit=1", keys, units, NOW)).toEqual({kind: "invalid"});
    expect(checkRewardCallback(`${signedQuery()}&extra=1`, keys, units, NOW)).toEqual({kind: "invalid"});
  });
  it("ignores signed callbacks for other units (such as the console test), stale rewards and missing nonces", () => {
    expect(checkRewardCallback(signedQuery({ad_unit: "1234567890"}), keys, units, NOW)).toEqual({kind: "ignored", reason: "unknown-unit"});
    expect(checkRewardCallback(signedQuery({timestamp: String(NOW - REWARD_MAX_AGE_MS - 1)}), keys, units, NOW)).toEqual({kind: "ignored", reason: "stale"});
    expect(checkRewardCallback(signedQuery({timestamp: String(NOW + 10 * 60 * 1000)}), keys, units, NOW)).toEqual({kind: "ignored", reason: "stale"});
    expect(checkRewardCallback(signedQuery({custom_data: "player-uid"}), keys, units, NOW)).toEqual({kind: "ignored", reason: "no-nonce"});
  });
  it("splits only a trailing signature and key id", () => {
    expect(splitSignedQuery("a=1&signature=abc_-&key_id=7")).toEqual({message: "a=1", signature: "abc_-", keyId: "7"});
    expect(splitSignedQuery("signature=abc&key_id=7")).toBeNull();
    expect(splitSignedQuery("a=1&signature=abc&key_id=x")).toBeNull();
  });
  it("reads the configured unit list and Google's key document", () => {
    expect([...configuredRewardedUnits(" 5224354917, junk ,ca-app-pub-1/2,")]).toEqual(["5224354917"]);
    expect(parseVerifierKeys({keys: [{keyId: 1, pem}, {keyId: 2}, "x"]})).toEqual(new Map([["1", pem]]));
    expect(parseVerifierKeys(null).size).toBe(0);
  });
  it("caches keys and refetches at most once a minute for an unknown key", async () => {
    let clock = NOW;
    const load = jest.fn(async () => ({keys: [{keyId: 1, pem}]}));
    const source = createVerifierKeySource(load, () => clock);
    await source("1"); await source("1"); expect(load).toHaveBeenCalledTimes(1);
    await source("2"); expect(load).toHaveBeenCalledTimes(1);
    clock += 61_000; await source("2"); expect(load).toHaveBeenCalledTimes(2);
  });
  it("records each nonce once without account data and tolerates Google's retries", async () => {
    const writes: Record<string, unknown>[] = [];
    let exists = false;
    const firestore = {collection: () => ({doc: () => ({create: async (data: Record<string, unknown>) => {
      if (exists) throw Object.assign(new Error("exists"), {code: 6});
      exists = true; writes.push(data);
    }})})} as unknown as Firestore;
    const reward = checkRewardCallback(signedQuery(), keys, units, NOW);
    if (reward.kind !== "reward") throw new Error("expected reward");
    await recordRewardVerification(firestore, reward, NOW);
    await expect(recordRewardVerification(firestore, reward, NOW)).resolves.toBeUndefined();
    expect(writes).toHaveLength(1);
    expect(Object.keys(writes[0]).sort()).toEqual(["adUnit", "expireAt", "rewardTimestampMs", "transactionId", "verifiedAtMs"]);
  });
});
