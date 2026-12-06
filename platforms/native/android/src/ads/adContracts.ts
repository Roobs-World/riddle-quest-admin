export type NativeAdState = Readonly<{
  mode: "disabled" | "test" | "production";
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
  presenting: boolean;
  recoveryRequired: boolean;
}>;
export type NativeAds = Readonly<{
  getState(): Promise<NativeAdState>;
  gatherConsent(): Promise<NativeAdState>;
  showPrivacyOptions(): Promise<NativeAdState>;
  setOwner(owner: string | null): Promise<void>;
  preload(owner: string): Promise<boolean>;
  show(owner: string): Promise<"dismissed" | "skipped" | "failed">;
  closeForRecovery(): Promise<void>;
  subscribe(listener: (state: NativeAdState) => void): () => void;
}>;
export const DISABLED_AD_STATE: NativeAdState = Object.freeze({mode: "disabled", canRequestAds: false, privacyOptionsRequired: false, presenting: false, recoveryRequired: false});

/** Reads only an authenticated server document, never a local Play receipt or preference. */
export function permitsInterstitial(document: Record<string, unknown> | null, uid: string): boolean {
  return document?.userId === uid && (document.androidProvider === "anonymous" || document.androidProvider === "google.com") &&
    document.hasPurchasedApp === false && document.hasActiveSubscription === false;
}
