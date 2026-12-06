import {NativeEventEmitter, NativeModules} from "react-native";
import type {NativeAds, NativeAdState} from "./adContracts";

export function getNativeAds(): NativeAds | null {
  const module = NativeModules.RiddleQuestAds;
  if (!module || !["getState", "gatherConsent", "showPrivacyOptions", "setOwner", "preload", "show", "closeForRecovery"].every(key => typeof module[key] === "function")) return null;
  const events = new NativeEventEmitter(module);
  return {
    getState: () => module.getState(), gatherConsent: () => module.gatherConsent(),
    showPrivacyOptions: () => module.showPrivacyOptions(), setOwner: owner => module.setOwner(owner),
    preload: owner => module.preload(owner), show: owner => module.show(owner),
    closeForRecovery: () => module.closeForRecovery(),
    subscribe(listener: (state: NativeAdState) => void) {
      const subscription = events.addListener("RiddleQuestAdsState", value => {
        if (typeof value === "object" && value !== null && "mode" in value && "canRequestAds" in value && "privacyOptionsRequired" in value && "presenting" in value &&
          (value.mode === "disabled" || value.mode === "test" || value.mode === "production") && typeof value.canRequestAds === "boolean" && typeof value.privacyOptionsRequired === "boolean" && typeof value.presenting === "boolean" && "recoveryRequired" in value && typeof value.recoveryRequired === "boolean") listener(value as NativeAdState);
      });
      return () => subscription.remove();
    },
  };
}
