import {NativeEventEmitter, NativeModules} from "react-native";
import {REWARDED_NONCE_PATTERN, type NativeAds, type NativeAdState} from "./adContracts";

export function getNativeAds(): NativeAds | null {
  const module = NativeModules.RiddleQuestAds;
  if (!module || !["getState", "gatherConsent", "showPrivacyOptions", "setOwner", "preload", "show", "preloadRewarded", "showRewarded", "closeForRecovery"].every(key => typeof module[key] === "function")) return null;
  const events = new NativeEventEmitter(module);
  return {
    getState: () => module.getState(), gatherConsent: () => module.gatherConsent(),
    showPrivacyOptions: () => module.showPrivacyOptions(), setOwner: owner => module.setOwner(owner),
    preload: owner => module.preload(owner), show: owner => module.show(owner),
    preloadRewarded: owner => module.preloadRewarded(owner),
    async showRewarded(owner) {
      const value: unknown = await module.showRewarded(owner);
      const outcome = typeof value === "object" && value !== null && "outcome" in value ? value.outcome : null;
      const nonce = typeof value === "object" && value !== null && "nonce" in value && typeof value.nonce === "string" && REWARDED_NONCE_PATTERN.test(value.nonce) ? value.nonce : null;
      if (outcome === "earned") return nonce ? {outcome, nonce} : {outcome: "failed", nonce: null};
      return {outcome: outcome === "dismissed" || outcome === "skipped" ? outcome : "failed", nonce: null};
    },
    closeForRecovery: () => module.closeForRecovery(),
    subscribe(listener: (state: NativeAdState) => void) {
      const subscription = events.addListener("RiddleQuestAdsState", value => {
        if (typeof value === "object" && value !== null && "mode" in value && "canRequestAds" in value && "privacyOptionsRequired" in value && "presenting" in value &&
          (value.mode === "disabled" || value.mode === "test" || value.mode === "production") && typeof value.canRequestAds === "boolean" && typeof value.privacyOptionsRequired === "boolean" && typeof value.presenting === "boolean" && "recoveryRequired" in value && typeof value.recoveryRequired === "boolean")
          listener({...(value as NativeAdState), rewardedAvailable: "rewardedAvailable" in value && value.rewardedAvailable === true});
      });
      return () => subscription.remove();
    },
  };
}
