/**
 * One frequency rule for every target that is allowed to show interstitials
 * (Facebook Instant Games and the Android AdMob build). Targets without ads
 * never import this module.
 */

/** Minimum gap between two successfully displayed interstitials. */
export const INTERSTITIAL_INTERVAL_MS = 90_000;
/** No interstitial for this long after a rewarded video the player chose to watch. */
export const REWARDED_SUPPRESSION_MS = 90_000;
/** Maximum interstitials displayed in one game session. */
export const INTERSTITIAL_SESSION_CAP = 10;

/** Places a game may ask for an interstitial; only the result screen is ever allowed. */
export type InterstitialPlacement = "startup" | "active_play" | "result";

/** Per-session interstitial bookkeeping. */
export type InterstitialFrequencyState = Readonly<{
  /** Successfully displayed interstitials this session. */
  shownThisSession: number;
  /** When the last interstitial finished displaying. */
  lastInterstitialAtMs?: number;
  /** When the last rewarded video finished displaying. */
  lastRewardedAtMs?: number;
  /** Whether the player owns an entitlement that removes interstitials. */
  adFree: boolean;
}>;

/** Starts a session with no impressions recorded. */
export const createInterstitialFrequencyState = (adFree = false): InterstitialFrequencyState => ({
  shownThisSession: 0,
  adFree,
});

/** Allows interstitials only at post-game results and within every frequency guard. */
export function canShowInterstitial(
  state: InterstitialFrequencyState,
  placement: InterstitialPlacement,
  nowMs: number,
): boolean {
  if (!Number.isSafeInteger(nowMs) || nowMs < 0) return false;
  if (placement !== "result" || state.adFree || state.shownThisSession >= INTERSTITIAL_SESSION_CAP) return false;
  if (state.lastInterstitialAtMs !== undefined && nowMs - state.lastInterstitialAtMs < INTERSTITIAL_INTERVAL_MS) {
    return false;
  }
  return state.lastRewardedAtMs === undefined || nowMs - state.lastRewardedAtMs >= REWARDED_SUPPRESSION_MS;
}

/** Records only a successfully displayed interstitial. */
export function recordInterstitialShown(state: InterstitialFrequencyState, nowMs: number): InterstitialFrequencyState {
  if (!Number.isSafeInteger(nowMs) || nowMs < 0) throw new Error("interstitial-time-invalid");
  return {...state, shownThisSession: state.shownThisSession + 1, lastInterstitialAtMs: nowMs};
}

/** Starts the post-rewarded-video suppression interval. */
export function recordRewardedShown(state: InterstitialFrequencyState, nowMs: number): InterstitialFrequencyState {
  if (!Number.isSafeInteger(nowMs) || nowMs < 0) throw new Error("rewarded-time-invalid");
  return {...state, lastRewardedAtMs: nowMs};
}
