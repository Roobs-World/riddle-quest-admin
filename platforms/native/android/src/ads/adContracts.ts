export type NativeAdState = Readonly<{
  mode: "disabled" | "test" | "production";
  canRequestAds: boolean;
  /** A rewarded unit is configured and consent currently allows requesting it. */
  rewardedAvailable: boolean;
  privacyOptionsRequired: boolean;
  presenting: boolean;
  recoveryRequired: boolean;
}>;
/** `earned` is only the SDK's reward callback; the server still waits for Google's signed verification. */
export type RewardedOutcome = "earned" | "dismissed" | "failed" | "skipped";
export type RewardedShowResult = Readonly<{outcome: RewardedOutcome; nonce: string | null}>;
export type NativeAds = Readonly<{
  getState(): Promise<NativeAdState>;
  gatherConsent(): Promise<NativeAdState>;
  showPrivacyOptions(): Promise<NativeAdState>;
  setOwner(owner: string | null): Promise<void>;
  preload(owner: string): Promise<boolean>;
  show(owner: string): Promise<"dismissed" | "skipped" | "failed">;
  preloadRewarded(owner: string): Promise<boolean>;
  /**
   * Native code creates a SecureRandom nonce and sends only that as AdMob server-side-verification
   * custom data (no account identifier). The nonce is returned so the server claim can name it.
   */
  showRewarded(owner: string): Promise<RewardedShowResult>;
  closeForRecovery(): Promise<void>;
  subscribe(listener: (state: NativeAdState) => void): () => void;
}>;
export const DISABLED_AD_STATE: NativeAdState = Object.freeze({mode: "disabled", canRequestAds: false, rewardedAvailable: false, privacyOptionsRequired: false, presenting: false, recoveryRequired: false});

/** Reads only an authenticated server document, never a local Play receipt or preference. */
export function permitsInterstitial(document: Record<string, unknown> | null, uid: string): boolean {
  return document?.userId === uid && (document.androidProvider === "anonymous" || document.androidProvider === "google.com") &&
    document.hasPurchasedApp === false && document.hasActiveSubscription === false;
}

/** Verification nonces are opaque, unguessable and short enough for AdMob custom data. */
export const REWARDED_NONCE_PATTERN = /^rv-[A-Za-z0-9-]{20,80}$/;
