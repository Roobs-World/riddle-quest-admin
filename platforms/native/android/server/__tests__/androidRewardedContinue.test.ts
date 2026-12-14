import {describe, expect, it, jest} from "@jest/globals";
import type {Firestore} from "firebase-admin/firestore";

jest.mock("../../../../../firebase-functions/src/shared/firebaseAdmin", () => ({admin: {firestore: jest.fn()}}));
jest.mock("../../../../../firebase-functions/src/gameplay/sessions/singlePlayerSession", () => ({grantAuthoritativeContinue: jest.fn()}));

import {bindRewardVerification} from "../androidRewardedContinue";

const claim = {gameMode: "classic" as const, riddleId: "classic-1", sessionToken: "session-token-0123456789", verificationNonce: "rv-3f1c2a9e-7b4d-4c1a-9e2f-0123456789ab", expectedOwnerId: "A"};

/** One verification document under a transactional Firestore subset. */
function store(initial?: Record<string, unknown>) {
  let data = initial;
  const firestore = {
    collection: () => ({doc: () => ({})}),
    runTransaction: async <T>(work: (transaction: unknown) => Promise<T>) => work({
      get: async () => ({exists: data !== undefined, data: () => data}),
      update: (_: unknown, patch: Record<string, unknown>) => {data = {...data, ...patch};},
    }),
  } as unknown as Firestore;
  return {firestore, read: () => data};
}

describe("rewarded continue claim binding", () => {
  it("waits while Google's signed callback has not arrived", async () => {
    await expect(bindRewardVerification(store().firestore, "A", claim)).resolves.toBe("pending");
  });
  it("binds a verified nonce to its first player and riddle, and allows that same claim to retry", async () => {
    const s = store({transactionId: "t"});
    await expect(bindRewardVerification(s.firestore, "A", claim)).resolves.toBe("bound");
    expect(typeof s.read()?.bindingHash).toBe("string");
    await expect(bindRewardVerification(s.firestore, "A", claim)).resolves.toBe("bound");
  });
  it("never lets one watched video fund a different riddle or another player", async () => {
    const s = store({transactionId: "t"});
    await bindRewardVerification(s.firestore, "A", claim);
    await expect(bindRewardVerification(s.firestore, "A", {...claim, riddleId: "classic-2"})).resolves.toBe("rejected");
    await expect(bindRewardVerification(s.firestore, "B", {...claim, expectedOwnerId: "B"})).resolves.toBe("rejected");
  });
});
