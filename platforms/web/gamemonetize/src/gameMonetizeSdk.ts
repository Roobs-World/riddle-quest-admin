import {isGameMonetizeGameId} from "./gameMonetizeGameId";

const sdkUrl = "https://api.gamemonetize.com/sdk.js";
type SdkEvent = {name: string};
type Listener = () => void;
declare global {
  interface Window {
    SDK_OPTIONS?: {gameId: string; onEvent(event: SdkEvent): void};
    sdk?: {showBanner(): void};
  }
}

let singleton: ReturnType<typeof createRuntime> | undefined;

/** One page owner survives React remounts and receives SDK ad lifecycle events. */
export function gameMonetizeRuntime() {
  singleton ??= createRuntime();
  return singleton;
}

function createRuntime() {
  const gameId = document.querySelector<HTMLMetaElement>('meta[name="gamemonetize-game-id"]')?.content;
  if (!isGameMonetizeGameId(gameId)) throw new Error("gamemonetize-game-id-required");
  if (window.SDK_OPTIONS || window.sdk || document.getElementById("gamemonetize-sdk")) {
    throw new Error("gamemonetize-sdk-already-owned");
  }
  let ready = false;
  let requestsEnabled = true;
  let adPaused = false;
  let pageHidden = false;
  let pending: {resolve(): void; timeout: ReturnType<typeof setTimeout>} | undefined;
  const listeners = new Set<Listener>();
  const paused = () => pageHidden || document.visibilityState !== "visible" || adPaused || pending !== undefined;
  const publish = () => { for (const listener of listeners) listener(); };
  const settle = () => {
    const request = pending;
    pending = undefined;
    if (request) clearTimeout(request.timeout);
    publish();
    request?.resolve();
  };
  const onEvent = ({name}: SdkEvent) => {
    if (name === "SDK_READY") ready = true;
    else if (name === "SDK_GAME_PAUSE") {
      adPaused = true;
      for (const media of document.querySelectorAll<HTMLMediaElement>("#root audio, #root video")) media.pause();
      publish();
    } else if (name === "SDK_GAME_START") {
      adPaused = false;
      settle();
    }
  };
  window.SDK_OPTIONS = {gameId, onEvent};
  const script = document.createElement("script");
  script.id = "gamemonetize-sdk";
  script.src = sdkUrl;
  script.async = true;
  script.onerror = () => {
    ready = false;
    requestsEnabled = false;
    if (!adPaused) settle();
  };
  document.head.append(script);
  document.addEventListener("visibilitychange", publish);
  window.addEventListener("pagehide", () => { pageHidden = true; publish(); });
  window.addEventListener("pageshow", () => { pageHidden = false; publish(); });
  return {
    paused,
    subscribe(listener: Listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    /** A player-selected menu/result transition offers an ad without promising delivery. */
    requestInterstitial(): Promise<void> {
      if (paused() || !ready || !requestsEnabled || typeof window.sdk?.showBanner !== "function") return Promise.resolve();
      return new Promise<void>(resolve => {
        const request = {resolve, timeout: setTimeout(() => {
          if (pending !== request || adPaused) return;
          // The SDK has no documented request ID or failure callback. Retire further
          // opportunities after an uncertain outcome, while still honoring late events.
          requestsEnabled = false;
          settle();
        }, 12_000)};
        pending = request;
        publish();
        try { window.sdk!.showBanner(); }
        catch {
          requestsEnabled = false;
          if (!adPaused) settle();
        }
      });
    },
  };
}
