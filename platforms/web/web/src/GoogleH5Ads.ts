import type {WebAdsRuntimeConfiguration} from "../tooling/webAdsBuild";

type ConsentData = {listenerId?: number; cmpStatus?: string; eventStatus?: string; vendor?: {consents?: Record<number, boolean>}; purpose?: {consents?: Record<number, boolean>}};
type TcfApi = {
  (command: "addEventListener", version: 2, callback: (data: ConsentData, success: boolean) => void): void;
  (command: "removeEventListener", version: 2, callback: (removed: boolean) => void, listenerId: number): void;
};
type AdConfig = {sound: "on" | "off"; preloadAdBreaks?: "auto"; onReady?: () => void};
type AdPlacement = {type: "next"; name: string; beforeAd: () => void; afterAd: () => void; adBreakDone: () => void};
type GoogleWindow = Window & {adsbygoogle?: Array<AdConfig | AdPlacement>; adConfig?: (value: AdConfig) => void; adBreak?: (value: AdPlacement) => void; __tcfapi?: TcfApi};
const sdkUrl = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";

/** Approval, origin, affirmative CMP consent and SDK readiness are independent gates. */
export function createGoogleH5Ads(config: Extract<WebAdsRuntimeConfiguration, {status: "approved"}>, lifecycle: {setAdActive: (value: boolean) => void; isPaused: () => boolean; isAudioEnabled: () => boolean; onAdFailure: () => void}) {
  const google = window as GoogleWindow;
  let consent = false;
  let ready = false;
  let initialized = false;
  let disposed = false;
  let pending: Promise<void> | undefined;
  let listenerId: number | undefined;
  let subscribedApi: TcfApi | undefined;
  let retryTimer: number | undefined;
  const removeConsentListener = () => {
    if (listenerId === undefined || !subscribedApi) return;
    const id = listenerId;
    listenerId = undefined;
    try { subscribedApi("removeEventListener", 2, () => undefined, id); } catch { /* Retired callbacks still fail the local lifetime guard. */ }
  };
  const initialize = () => {
    if (disposed || initialized || location.origin !== config.siteOrigin) return;
    initialized = true;
    google.adsbygoogle ??= [];
    google.adBreak = value => { google.adsbygoogle!.push(value); };
    google.adConfig = value => { google.adsbygoogle!.push(value); };
    google.adConfig({sound: lifecycle.isAudioEnabled() ? "on" : "off", preloadAdBreaks: "auto", onReady: () => { if (!disposed) ready = true; }});
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `${sdkUrl}?client=${encodeURIComponent(config.publisherId)}`;
    script.dataset.adFrequencyHint = "180s";
    script.onerror = () => { ready = false; };
    document.head.append(script);
  };
  // Explicit opt-in is required globally; absent signals never grant consent.
  const onConsent = (data: ConsentData, success: boolean) => {
    if (typeof data?.listenerId === "number") listenerId = data.listenerId;
    if (disposed) { removeConsentListener(); return; }
    consent = success && data?.cmpStatus === "loaded" && ["tcloaded", "useractioncomplete"].includes(data.eventStatus ?? "") &&
      data.vendor?.consents?.[755] === true && [1, 2, 3, 4, 7, 9, 10].every(purpose => data.purpose?.consents?.[purpose] === true);
    if (consent) { try { initialize(); } catch { ready = false; consent = false; } }
  };
  let attempts = 0;
  const subscribe = () => {
    if (disposed) return;
    if (typeof google.__tcfapi === "function") {
      subscribedApi = google.__tcfapi;
      try { subscribedApi("addEventListener", 2, onConsent); } catch { consent = false; }
      return;
    }
    if (++attempts < 100) retryTimer = window.setTimeout(subscribe, 100);
  };
  if (location.origin === config.siteOrigin) subscribe();
  return {
    /** The target calls this only from the player's acknowledged, saved single-player Next action. */
    beforeResultContinue(): Promise<void> {
      if (pending) return pending;
      if (disposed || location.origin !== config.siteOrigin || !consent || !ready || lifecycle.isPaused() || !google.adBreak || !google.adConfig) return Promise.resolve();
      let finish!: () => void;
      pending = new Promise<void>(resolve => { finish = resolve; });
      const current = pending;
      let completed = false;
      let invoked = false;
      const complete = () => {
        if (completed) return;
        completed = true;
        try { lifecycle.setAdActive(false); }
        finally { pending = undefined; finish(); }
      };
      try {
        // Preserve the requesting route and silence play while Google resolves this break, including no-fill.
        const sound = lifecycle.isAudioEnabled() ? "on" : "off";
        google.adConfig({sound});
        lifecycle.setAdActive(true);
        invoked = true;
        google.adBreak({type: "next", name: "round-complete-next",
          beforeAd: () => { if (!completed) lifecycle.setAdActive(true); },
          afterAd: () => { if (!completed) lifecycle.setAdActive(false); },
          adBreakDone: complete});
      } catch {
        if (!invoked) complete();
        else if (!completed) {
          // A provider may have scheduled presentation before throwing. Retire the game for explicit reload.
          ready = false;
          consent = false;
          lifecycle.onAdFailure();
        }
      }
      return current;
    },
    dispose() {
      disposed = true;
      consent = false;
      ready = false;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      removeConsentListener();
      // Do not fake completion of a visible provider ad. Its real callbacks retain the pause owner.
    },
  };
}
