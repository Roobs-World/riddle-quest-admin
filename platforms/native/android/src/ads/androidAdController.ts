import {DISABLED_AD_STATE, permitsInterstitial, type NativeAds, type NativeAdState, type RewardedShowResult} from "./adContracts";
import {
  canShowInterstitial,
  createInterstitialFrequencyState,
  recordInterstitialShown,
  recordRewardedShown,
  type InterstitialFrequencyState,
} from "../../../../../src/commerce/ads/interstitialFrequency";

type Owner = Readonly<{uid: string; token: string}>;
type Options = Readonly<{
  native: NativeAds;
  currentUid(): string | null;
  loadUserDocument(uid: string): Promise<Record<string, unknown> | null>;
  foreground(): boolean;
  onPresentation(presenting: boolean): void;
  /** Wall clock for the shared frequency rule; injectable for tests. */
  now?: () => number;
}>;
let nextLifetime = 0;
/** Scope admission and asynchronous work to one verified account lifetime. */
export function createAndroidAdController(options: Options) {
  const now = options.now ?? Date.now;
  let owner: Owner | null = null;
  let disposed = false;
  let state = DISABLED_AD_STATE;
  let preload: Promise<void> | null = null;
  let rewardedPreload: Promise<void> | null = null;
  let busy = false;
  /** One app session: the same cooldown, cap and post-rewarded pause as the Facebook build. */
  let frequency: InterstitialFrequencyState = createInterstitialFrequencyState();
  const listeners = new Set<() => void>();
  const current = (expected: Owner) => !disposed && owner === expected && options.currentUid() === expected.uid && options.foreground();
  const publish = (next: NativeAdState) => {
    if (disposed) return;
    const changedAdmission = (!state.canRequestAds || state.presenting) && next.canRequestAds && !next.presenting;
    state = next;
    options.onPresentation(next.presenting);
    for (const listener of listeners) listener();
    if (changedAdmission) void Promise.resolve().then(prepare);
  };
  const unsubscribe = options.native.subscribe(publish);
  const eligible = async (expected: Owner): Promise<boolean> => {
    if (!current(expected) || state.mode === "disabled" || !state.canRequestAds || state.presenting || state.recoveryRequired) return false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const document = await Promise.race([
        options.loadUserDocument(expected.uid),
        new Promise<null>(resolve => {timer = setTimeout(() => resolve(null), 1500);}),
      ]);
      return current(expected) && state.canRequestAds && !state.presenting && !state.recoveryRequired && permitsInterstitial(document, expected.uid);
    } catch {return false;} finally {clearTimeout(timer);}
  };
  const prepare = (): Promise<void> => {
    if (preload) return preload;
    const expected = owner;
    const work = (async () => {
      if (!expected || busy || !await eligible(expected)) return;
      if (current(expected)) await options.native.preload(expected.token).catch(() => false);
    })();
    preload = work;
    void work.finally(() => {if (preload === work) preload = null;});
    return work;
  };
  /** Clock reads that fail or go backwards never permit an impression. */
  const time = (): number | null => {
    try {const value = now(); return Number.isSafeInteger(value) && value >= 0 ? value : null;} catch {return null;}
  };
  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {listeners.add(listener); return () => {listeners.delete(listener);};},
    async start() {try {publish(await options.native.gatherConsent());} catch {publish(DISABLED_AD_STATE);}},
    /** Call on verified account replacement, leaving hosted solo, foreground changes and purchase changes. */
    async bind(uid: string | null) {
      owner = uid ? {uid, token: `android-ad-session-${++nextLifetime}`} : null;
      const expected = owner;
      preload = null;
      rewardedPreload = null;
      for (const listener of listeners) listener();
      await options.native.setOwner(expected?.token ?? null).catch(() => undefined);
      if (expected && current(expected)) void prepare();
    },
    prepare,
    /**
     * Invoked only by the authoritative result's Continue action; never requests a new ad here.
     * The shared rule allows one interstitial per 90 seconds, ten per session, and none within
     * 90 seconds of a rewarded video.
     */
    async atResult(): Promise<void> {
      const expected = owner;
      const startedAt = time();
      if (busy || !expected || startedAt === null || !canShowInterstitial(frequency, "result", startedAt)) return;
      busy = true;
      try {
        if (await eligible(expected) && current(expected)) {
          const outcome = await options.native.show(expected.token);
          const shownAt = time();
          // Only an actually displayed impression counts; a clock fault ends interstitials for the session.
          if (outcome === "dismissed") frequency = shownAt !== null && shownAt >= startedAt
            ? recordInterstitialShown(frequency, shownAt)
            : {...frequency, shownThisSession: Number.MAX_SAFE_INTEGER};
        }
      } catch { /* Ad failures never change the authoritative game result. */ }
      finally {busy = false;}
    },
    /** Whether the player may be offered a rewarded continue right now (UI hint; show re-checks everything). */
    rewardedOffered: () => !disposed && owner !== null && state.mode !== "disabled" && state.rewardedAvailable && state.canRequestAds && !state.presenting && !state.recoveryRequired,
    /** Starts loading a rewarded video once the player is offered a continue. */
    prepareRewarded(): Promise<void> {
      if (rewardedPreload) return rewardedPreload;
      const expected = owner;
      const work = (async () => {
        if (!expected || busy || !state.rewardedAvailable || !await eligible(expected)) return;
        if (current(expected)) await options.native.preloadRewarded(expected.token).catch(() => false);
      })();
      rewardedPreload = work;
      void work.finally(() => {if (rewardedPreload === work) rewardedPreload = null;});
      return work;
    },
    /**
     * Shows a rewarded video the player explicitly asked for. `earned` grants nothing here:
     * the server grants the continue only after Google's signed callback for this nonce.
     */
    async showRewarded(): Promise<RewardedShowResult | {outcome: "unavailable"; nonce: null}> {
      const unavailable = {outcome: "unavailable", nonce: null} as const;
      const expected = owner;
      if (busy || !expected || !state.rewardedAvailable) return unavailable;
      busy = true;
      try {
        if (!await eligible(expected) || !current(expected) || !state.rewardedAvailable) return unavailable;
        const result = await options.native.showRewarded(expected.token);
        const shownAt = time();
        if ((result.outcome === "earned" || result.outcome === "dismissed") && shownAt !== null) frequency = recordRewardedShown(frequency, shownAt);
        // An earned reward stays claimable even if the account view changed: the server binds it to the caller.
        return current(expected) || result.outcome === "earned" ? result : unavailable;
      } catch {return {outcome: "failed", nonce: null};}
      finally {busy = false;}
    },
    async privacyOptions() {
      if (disposed || state.presenting || state.recoveryRequired || !state.privacyOptionsRequired || !options.foreground()) return;
      try {publish(await options.native.showPrivacyOptions());} catch { /* The native state remains authoritative. */ }
    },
    async closeForRecovery() {if (state.recoveryRequired) await options.native.closeForRecovery();},
    dispose() {
      disposed = true; owner = null; unsubscribe(); listeners.clear();
      void options.native.setOwner(null).catch(() => undefined);
    },
  };
}
export type AndroidAdController = ReturnType<typeof createAndroidAdController>;
