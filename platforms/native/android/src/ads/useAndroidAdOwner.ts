import {useEffect, useLayoutEffect, useRef} from "react";
import {AppState} from "react-native";
import type {AndroidAdController} from "./androidAdController";
import type {AndroidCommerce} from "../billing/androidCommerce";
import type {PlayBillingPort} from "../billing/playBillingTypes";

/** A successful restore is an admission prerequisite, never a swallowed recovery Promise. */
export function useAndroidAdOwner(ads: AndroidAdController | null | undefined, uid: string | null, commerce: AndroidCommerce | null, billing: PlayBillingPort | null, authEpoch = 0) {
  const revision = useRef(0);
  useLayoutEffect(() => {
    let active = true;
    const reconcile = async () => {
      const expected = ++revision.current;
      await ads?.bind(null);
      if (!ads || ads.getSnapshot().mode === "disabled" || !uid || !commerce || AppState.currentState !== "active") return;
      try {
        const restored = await commerce.restore();
        if (!active || expected !== revision.current || restored.failedPurchases !== 0 || restored.activeSkus.length > 0 || AppState.currentState !== "active") return;
        await ads.bind(uid);
      } catch { /* Unknown entitlement is ineligible. */ }
    };
    void reconcile();
    let allowed = ads?.getSnapshot().canRequestAds ?? false;
    const nativeState = ads?.subscribe(() => {
      const next = ads.getSnapshot().canRequestAds;
      if (next === allowed) return;
      allowed = next;
      void reconcile();
    });
    const foreground = AppState.addEventListener("change", () => {void reconcile();});
    const purchases = billing?.onPurchasesChanged?.(() => {void reconcile();});
    return () => {active = false; ++revision.current; foreground.remove(); purchases?.(); nativeState?.(); void ads?.bind(null);};
  }, [ads, uid, commerce, billing, authEpoch]);
  useEffect(() => {void ads?.prepare();}, [ads, uid]);
}
