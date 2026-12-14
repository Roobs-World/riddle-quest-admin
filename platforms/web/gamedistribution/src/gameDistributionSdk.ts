const sdkUrl = "https://html5.api.gamedistribution.com/main.min.js";
type SdkEvent = {name: string};
type GameDistributionApi = {showAd(): Promise<unknown> | void};
type Listener = () => void;
declare global {
  interface Window {
    GD_OPTIONS?: {gameId: string; onEvent(event: SdkEvent): void};
    gdsdk?: GameDistributionApi;
  }
}

const gameDistributionGameId = document.querySelector<HTMLMetaElement>('meta[name="gamedistribution-game-id"]')?.content || null;
let singleton: ReturnType<typeof createRuntime> | undefined;

/** One SDK instance owns ad events for the page, including across React remounts. */
export function gameDistributionRuntime() {
  if (!singleton) singleton = createRuntime();
  return singleton;
}

function createRuntime() {
  const gameId = gameDistributionGameId;
  if (!gameId || !/^[a-f0-9]{32}$/u.test(gameId)) throw new Error("gamedistribution-game-id-required");
  let sdkReady = false;
  let adPaused = false;
  let pageHidden = false;
  let pending: {resolve(): void; timeout: ReturnType<typeof setTimeout>} | undefined;
  const listeners = new Set<Listener>();
  const paused = () => pageHidden || document.visibilityState !== "visible" || adPaused || pending !== undefined;
  const publish = () => { for (const listener of listeners) listener(); };
  const complete = () => {
    const request = pending;
    pending = undefined;
    if (request) clearTimeout(request.timeout);
    publish();
    request?.resolve();
  };
  const onEvent = ({name}: SdkEvent) => {
    if (name === "SDK_READY") sdkReady = true;
    else if (name === "SDK_GAME_PAUSE") {
      adPaused = true;
      // Pause before rendering an ad; game-owned HTML media must also stay silent.
      for (const media of document.querySelectorAll<HTMLMediaElement>("#root audio, #root video")) media.pause();
      publish();
    } else if (name === "SDK_GAME_START") {
      adPaused = false;
      complete();
    } else if (name === "SDK_ERROR" || name === "AD_ERROR") {
      if (name === "SDK_ERROR") sdkReady = false;
      adPaused = false;
      complete();
    }
    // No tracking, targeting, third-party services or rewarded grants are performed by this game.
  };
  if (window.GD_OPTIONS || document.getElementById("gamedistribution-jssdk")) {
    throw new Error("gamedistribution-sdk-already-owned");
  }
  window.GD_OPTIONS = {gameId, onEvent};
  const script = document.createElement("script");
  script.id = "gamedistribution-jssdk";
  script.src = sdkUrl;
  script.async = true;
  script.onerror = () => { sdkReady = false; adPaused = false; complete(); };
  document.head.append(script);
  document.addEventListener("visibilitychange", publish);
  window.addEventListener("pagehide", () => { pageHidden = true; publish(); });
  window.addEventListener("pageshow", () => { pageHidden = false; publish(); });
  return {
    paused,
    subscribe(listener: Listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    /** Called synchronously from a player-selected menu/result button, never during a round. */
    requestInterstitial(): Promise<void> {
      if (paused() || !sdkReady || typeof window.gdsdk?.showAd !== "function") return Promise.resolve();
      return new Promise<void>(resolve => {
        const request = {resolve, timeout: setTimeout(() => {
          if (pending === request && !adPaused) complete();
        }, 12_000)};
        pending = request;
        publish();
        try {
          const result = window.gdsdk!.showAd();
          if (result && typeof result.then === "function") {
            void result.then(() => { if (pending === request && !adPaused) complete(); }, () => {
              if (pending !== request) return;
              adPaused = false;
              complete();
            });
          }
        } catch {
          adPaused = false;
          complete();
        }
      });
    },
  };
}
