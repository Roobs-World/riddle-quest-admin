import type {WebAdsRuntimeConfiguration} from "../tooling/webAdsBuild";

type ConsentData = {cmpStatus?: string; eventStatus?: string; vendor?: {consents?: Record<number, boolean>}; purpose?: {consents?: Record<number, boolean>}};
type TcfApi = (command: "addEventListener", version: 2, callback: (data: ConsentData, success: boolean) => void) => void;
type AdConfig = {sound: "off"; preloadAdBreaks?: "auto"; onReady?: () => void};
type AdPlacement = {type: "browse"; name: string; beforeAd: () => void; afterAd: () => void; adBreakDone: () => void};
type GoogleWindow = Window & {adsbygoogle?: Array<AdConfig | AdPlacement>; adConfig?: (value: AdConfig) => void; adBreak?: (value: AdPlacement) => void; __tcfapi?: TcfApi};
const sdkUrl = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";

/** Approval and affirmative CMP consent are separate gates; neither defaults to granted. */
export function createGoogleH5Ads(config: Extract<WebAdsRuntimeConfiguration, {status: "approved"}>, lifecycle: {setAdActive: (value: boolean) => void; isPaused: () => boolean}) {
  const google = window as GoogleWindow;
  let consent = false;
  let ready = false;
  let initialized = false;
  let pending: Promise<void> | undefined;
  const initialize = () => {
    if (initialized || location.origin !== config.siteOrigin) return;
    initialized = true;
    google.adsbygoogle ??= [];
    google.adBreak = value => { google.adsbygoogle!.push(value); };
    google.adConfig = value => { google.adsbygoogle!.push(value); };
    google.adConfig({sound: "off", preloadAdBreaks: "auto", onReady: () => { ready = true; }});
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src = `${sdkUrl}?client=${encodeURIComponent(config.publisherId)}`;
    script.dataset.adFrequencyHint = "180s";
    script.onerror = () => { ready = false; };
    document.head.append(script);
  };
  // This conservative mode requires explicit opt-in globally, even where GDPR is not applicable.
  const onConsent = (data: ConsentData, success: boolean) => {
    consent = success && data?.cmpStatus === "loaded" && ["tcloaded", "useractioncomplete"].includes(data.eventStatus ?? "") &&
      data.vendor?.consents?.[755] === true && [1, 2, 3, 4, 7, 9, 10].every(purpose => data.purpose?.consents?.[purpose] === true);
    if (consent) { try { initialize(); } catch { ready = false; consent = false; } }
  };
  let attempts = 0;
  const subscribe = () => {
    if (typeof google.__tcfapi === "function") {
      try { google.__tcfapi("addEventListener", 2, onConsent); } catch { consent = false; }
      return;
    }
    if (++attempts < 100) window.setTimeout(subscribe, 100);
  };
  if (location.origin === config.siteOrigin) subscribe();
  return {
    /** Called by the player's Continue-to-menu action after a saved round. No rewards are granted. */
    beforeResultContinue(): Promise<void> {
      if (!consent || !ready || lifecycle.isPaused() || !google.adBreak || !google.adConfig) return Promise.resolve();
      if (pending) return pending;
      let finish!: () => void;
      pending = new Promise<void>(resolve => { finish = resolve; });
      const current = pending;
      let completed = false;
      const complete = () => {
        if (completed) return;
        completed = true;
        try { lifecycle.setAdActive(false); }
        finally { pending = undefined; finish(); }
      };
      try {
        google.adConfig({sound: "off"});
        google.adBreak({type: "browse", name: "round-complete-menu", beforeAd: () => { if (!completed) lifecycle.setAdActive(true); }, afterAd: () => { if (!completed) lifecycle.setAdActive(false); }, adBreakDone: complete});
      } catch { complete(); }
      return current;
    },
  };
}
