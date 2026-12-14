/** The official PlayKovo SDK, loaded by the first script in index.html (a PlayKovo integration rule). */
export const playKovoSdkUrl = "https://playkovo.com/sdk/playkovo-sdk.js";
const initTimeoutMs = 8_000;

type PlayKovoEvent = "pause" | "resume" | "audio";
type PlayKovoSdk = {
  init(): Promise<{ready?: boolean; localPreview?: boolean}>;
  on(event: PlayKovoEvent, listener: (payload: {muted?: boolean}) => void): void;
  off?(event: PlayKovoEvent, listener: (payload: {muted?: boolean}) => void): void;
  isMuted?(): boolean;
  gameplayStart?(): void;
  gameplayStop?(): void;
  loadingFinished?(): void;
};
declare global {
  interface Window { PlayKovoSDK?: PlayKovoSdk; }
}

type Listener = () => void;
let singleton: ReturnType<typeof createRuntime> | undefined;

/** One page owner survives React remounts. This release shows no ads and grants no rewards. */
export function playKovoRuntime() {
  singleton ??= createRuntime();
  return singleton;
}

function createRuntime() {
  let sdk: PlayKovoSdk | undefined;
  let platformPaused = false;
  let platformMuted = false;
  let pageHidden = false;
  const listeners = new Set<Listener>();
  const publish = () => { for (const listener of listeners) listener(); };
  const paused = () => pageHidden || document.visibilityState !== "visible" || platformPaused;

  const ready = (async () => {
    const candidate = window.PlayKovoSDK;
    if (!candidate || typeof candidate.init !== "function") return;
    try {
      await Promise.race([
        candidate.init(),
        new Promise((_, reject) => setTimeout(() => reject(new Error("playkovo-init-timeout")), initTimeoutMs)),
      ]);
    } catch {
      // A slow or failed bridge must not stall the game: continue fully offline with local saves.
      return;
    }
    sdk = candidate;
    // Subscribing to pause/resume tells PlayKovo the game really pauses itself.
    sdk.on("pause", () => { platformPaused = true; publish(); });
    sdk.on("resume", () => { platformPaused = false; publish(); });
    sdk.on("audio", ({muted}) => { platformMuted = muted === true; publish(); });
    platformMuted = sdk.isMuted?.() === true;
    publish();
  })();

  document.addEventListener("visibilitychange", publish);
  window.addEventListener("pagehide", () => { pageHidden = true; publish(); });
  window.addEventListener("pageshow", () => { pageHidden = false; publish(); });

  const call = (method: "gameplayStart" | "gameplayStop" | "loadingFinished") => {
    try { sdk?.[method]?.(); } catch { /* Optional lifecycle reporting never interrupts play. */ }
  };
  return {
    ready,
    paused,
    muted: () => platformMuted,
    subscribe(listener: Listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    loadingFinished: () => { void ready.then(() => call("loadingFinished")); },
    gameplay(active: boolean) { void ready.then(() => call(active ? "gameplayStart" : "gameplayStop")); },
  };
}
