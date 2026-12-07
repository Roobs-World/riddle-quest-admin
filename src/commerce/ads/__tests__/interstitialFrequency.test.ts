import {describe, expect, test} from "@jest/globals";
import {
  canShowInterstitial,
  createInterstitialFrequencyState,
  recordInterstitialShown,
  recordRewardedShown,
} from "../interstitialFrequency";

describe("shared interstitial frequency policy", () => {
  test("never allows startup, active-play, or ad-free impressions", () => {
    /** Provides state behavior. */
    const state = createInterstitialFrequencyState();
    expect(canShowInterstitial(state, "startup", 1_000_000)).toBe(false);
    expect(canShowInterstitial(state, "active_play", 1_000_000)).toBe(false);
    expect(canShowInterstitial(createInterstitialFrequencyState(true), "result", 1_000_000)).toBe(false);
    expect(canShowInterstitial(state, "result", Number.NaN)).toBe(false);
    expect(canShowInterstitial(state, "result", -1)).toBe(false);
  });

  test("requires 90 seconds between successful result-screen impressions", () => {
    /** Provides shown behavior. */
    const shown = recordInterstitialShown(createInterstitialFrequencyState(), 1_000_000);
    expect(canShowInterstitial(shown, "result", 1_089_999)).toBe(false);
    expect(canShowInterstitial(shown, "result", 1_090_000)).toBe(true);
  });

  test("suppresses interstitials for 90 seconds after rewarded video", () => {
    /** Provides rewarded behavior. */
    const rewarded = recordRewardedShown(createInterstitialFrequencyState(), 1_000_000);
    expect(canShowInterstitial(rewarded, "result", 1_089_999)).toBe(false);
    expect(canShowInterstitial(rewarded, "result", 1_090_000)).toBe(true);
  });

  test("caps a session after ten successful impressions", () => {
    /** Provides state behavior. */
    let state = createInterstitialFrequencyState();
    for (let index = 0; index < 10; index += 1) {
      /** Provides now behavior. */
      const now = 1_000_000 + index * 90_000;
      expect(canShowInterstitial(state, "result", now)).toBe(true);
      state = recordInterstitialShown(state, now);
    }
    expect(canShowInterstitial(state, "result", 2_000_000)).toBe(false);
  });
});
