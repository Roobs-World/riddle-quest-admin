import {describe, expect, it, jest} from "@jest/globals";
import {createAndroidAdController} from "../ads/androidAdController";
import {createAndroidRewardedContinue, REWARDED_CLAIM_DELAYS_MS, type RewardedClaimResult} from "../ads/androidRewardedContinue";
import type {NativeAds, NativeAdState, RewardedShowResult} from "../ads/adContracts";

const NONCE = "rv-0123456789abcdef0123456789abcdef";
const ready: NativeAdState = {mode: "test", canRequestAds: true, rewardedAvailable: true, privacyOptionsRequired: false, presenting: false, recoveryRequired: false};
const doc = {userId: "A", androidProvider: "anonymous", hasPurchasedApp: false, hasActiveSubscription: false};

/** Controller over a fake native module and a controllable clock. */
async function setup(state: NativeAdState = ready) {
  let clock = 1_000_000;
  const native = {
    closeForRecovery: jest.fn(async () => {}), getState: jest.fn(async () => state), gatherConsent: jest.fn(async () => state), showPrivacyOptions: jest.fn(async () => state),
    setOwner: jest.fn(async () => {}), preload: jest.fn(async () => true), show: jest.fn<NativeAds["show"]>(async () => "dismissed"),
    preloadRewarded: jest.fn(async () => true), showRewarded: jest.fn<NativeAds["showRewarded"]>(async () => ({outcome: "earned", nonce: NONCE})),
    subscribe: () => () => {},
  } satisfies NativeAds;
  const ads = createAndroidAdController({native, currentUid: () => "A", loadUserDocument: async () => doc, foreground: () => true, onPresentation: () => {}, now: () => clock});
  await ads.start(); await ads.bind("A");
  return {ads, native, advance: (ms: number) => {clock += ms;}};
}

describe("Android interstitial timing (shared rule with Facebook)", () => {
  it("shows at most one interstitial per 90 seconds of completed riddles", async () => {
    const f = await setup();
    await f.ads.atResult(); expect(f.native.show).toHaveBeenCalledTimes(1);
    f.advance(30_000); await f.ads.atResult();
    f.advance(59_999); await f.ads.atResult(); expect(f.native.show).toHaveBeenCalledTimes(1);
    f.advance(1); await f.ads.atResult(); expect(f.native.show).toHaveBeenCalledTimes(2);
    f.ads.dispose();
  });
  it("does not start the cooldown when nothing was displayed", async () => {
    const f = await setup();
    f.native.show.mockResolvedValueOnce("skipped"); await f.ads.atResult();
    f.native.show.mockResolvedValueOnce("failed"); await f.ads.atResult();
    await f.ads.atResult(); expect(f.native.show).toHaveBeenCalledTimes(3);
    f.ads.dispose();
  });
  it("caps a session at ten interstitials", async () => {
    const f = await setup();
    for (let index = 0; index < 12; index += 1) {await f.ads.atResult(); f.advance(90_000);}
    expect(f.native.show).toHaveBeenCalledTimes(10);
    f.ads.dispose();
  });
  it("pauses interstitials for 90 seconds after a rewarded video", async () => {
    const f = await setup();
    await expect(f.ads.showRewarded()).resolves.toEqual({outcome: "earned", nonce: NONCE});
    f.advance(89_999); await f.ads.atResult(); expect(f.native.show).not.toHaveBeenCalled();
    f.advance(1); await f.ads.atResult(); expect(f.native.show).toHaveBeenCalledTimes(1);
    f.ads.dispose();
  });
  it("never shows when the clock cannot be read", async () => {
    const native = (await setup()).native;
    const ads = createAndroidAdController({native, currentUid: () => "A", loadUserDocument: async () => doc, foreground: () => true, onPresentation: () => {}, now: () => Number.NaN});
    await ads.start(); await ads.bind("A"); await ads.atResult();
    expect(native.show).toHaveBeenCalledTimes(0); ads.dispose();
  });
});

describe("Android rewarded admission", () => {
  it("is offered and shown only with a configured rewarded unit and consent", async () => {
    const off = await setup({...ready, rewardedAvailable: false});
    expect(off.ads.rewardedOffered()).toBe(false);
    await off.ads.prepareRewarded(); expect(off.native.preloadRewarded).not.toHaveBeenCalled();
    await expect(off.ads.showRewarded()).resolves.toEqual({outcome: "unavailable", nonce: null}); off.ads.dispose();
    const refused = await setup({...ready, canRequestAds: false});
    expect(refused.ads.rewardedOffered()).toBe(false); refused.ads.dispose();
    const on = await setup();
    expect(on.ads.rewardedOffered()).toBe(true);
    await on.ads.prepareRewarded(); expect(on.native.preloadRewarded).toHaveBeenCalledTimes(1); on.ads.dispose();
  });
  it("is not offered before an account is bound", async () => {
    const f = await setup(); await f.ads.bind(null);
    expect(f.ads.rewardedOffered()).toBe(false); f.ads.dispose();
  });
});

describe("rewarded continue claim", () => {
  const input = {gameMode: "classic" as const, riddleId: "r1", sessionToken: "s1"};
  const flow = (show: () => Promise<RewardedShowResult | {outcome: "unavailable"; nonce: null}>, claim: (value: unknown) => Promise<RewardedClaimResult>) => {
    const wait = jest.fn(async (_ms: number) => {});
    return {wait, rewarded: createAndroidRewardedContinue({showRewarded: show, claim, isActive: () => true, wait})};
  };
  it("claims with the nonce the native layer sent to Google, retrying while verification is pending", async () => {
    const claim = jest.fn<(value: unknown) => Promise<RewardedClaimResult>>()
      .mockResolvedValueOnce({status: "pending"}).mockResolvedValueOnce({status: "granted"});
    const {rewarded, wait} = flow(async () => ({outcome: "earned", nonce: NONCE}), claim);
    await expect(rewarded.request(input)).resolves.toBe("granted");
    expect(claim).toHaveBeenLastCalledWith({...input, verificationNonce: NONCE});
    expect(wait).toHaveBeenCalledWith(REWARDED_CLAIM_DELAYS_MS[0]);
  });
  it("grants nothing when the player closes the video early", async () => {
    const claim = jest.fn(async () => ({status: "granted"} as const));
    const {rewarded} = flow(async () => ({outcome: "dismissed", nonce: null}), claim);
    await expect(rewarded.request(input)).resolves.toBe("cancelled"); expect(claim).not.toHaveBeenCalled();
  });
  it("keeps a watched video for its riddle so a retry never replays the ad", async () => {
    const show = jest.fn(async () => ({outcome: "earned", nonce: NONCE} as const));
    const claim = jest.fn(async () => ({status: "pending"} as const));
    const {rewarded} = flow(show, claim);
    await expect(rewarded.request(input)).resolves.toBe("pending");
    expect(claim).toHaveBeenCalledTimes(REWARDED_CLAIM_DELAYS_MS.length + 1);
    expect(rewarded.hasPendingReward(input)).toBe(true);
    claim.mockResolvedValueOnce({status: "granted"} as never);
    await expect(rewarded.request(input)).resolves.toBe("granted"); expect(show).toHaveBeenCalledTimes(1);
  });
  it("discards a watched video when the riddle changed or the server rejects it", async () => {
    const show = jest.fn(async () => ({outcome: "earned", nonce: NONCE} as const));
    const claim = jest.fn(async () => ({status: "rejected"} as const));
    const {rewarded} = flow(show, claim);
    await expect(rewarded.request(input)).resolves.toBe("unavailable");
    expect(rewarded.hasPendingReward(input)).toBe(false);
  });
});
