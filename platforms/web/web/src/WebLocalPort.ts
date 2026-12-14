import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LifecycleCapability} from "../../../../src/platform/contracts/capabilities";

/** Keeps provider breaks, focus and visibility independent of the player's mute preference. */
export function createWebLocalPort(synchronize: (update: () => void) => void = update => update(), readAudioState: () => boolean = () => false) {
  let adActive = false;
  let focused = document.hasFocus();
  let disposed = false;
  let failure = false;
  const changes = new Set<() => void>();
  const pauses = new Set<() => void>();
  const resumes = new Set<() => void>();
  const audio = new Set<(enabled: boolean) => void>();
  const paused = () => disposed || failure || adActive || !focused || document.visibilityState !== "visible";
  const emit = () => {
    if (disposed) return;
    const isPaused = paused();
    for (const callback of changes) callback();
    for (const callback of audio) callback(!isPaused);
    for (const callback of isPaused ? pauses : resumes) callback();
  };
  const focus = () => { focused = true; emit(); };
  const blur = () => { focused = false; emit(); };
  const pageShow = () => { focused = document.hasFocus(); emit(); };
  const subscribe = (set: Set<() => void>, callback: () => void) => { set.add(callback); return () => { set.delete(callback); }; };
  document.addEventListener("visibilitychange", emit);
  window.addEventListener("focus", focus);
  window.addEventListener("blur", blur);
  window.addEventListener("pagehide", blur);
  window.addEventListener("pageshow", pageShow);
  const lifecycle: LifecycleCapability = {
    onPause(callback) { const cleanup = subscribe(pauses, callback); if (paused()) callback(); return cleanup; },
    onResume: callback => subscribe(resumes, callback),
  };
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: false,
    firstFrameReady() {}, gameReady() {},
    async loadData() { return localStorage.getItem("riddle-quest:web:save:v1") ?? ""; },
    async saveData(value) { localStorage.setItem("riddle-quest:web:save:v1", value); },
    async getLanguage() { return navigator.language || "en"; },
    isAudioEnabled: () => !paused(),
    onAudioEnabledChange(callback) { audio.add(callback); callback(!paused()); return () => { audio.delete(callback); }; },
    onPause: lifecycle.onPause,
    onResume: callback => lifecycle.onResume!(callback),
    logError() {}, logWarning() {},
  };
  return {sdk, lifecycle, isPaused: paused, isAudioEnabled: readAudioState, needsReload: () => failure,
    onAdFailure() { if (!disposed) {failure = true; synchronize(emit);} },
    subscribe: (callback: () => void) => subscribe(changes, callback),
    setAdActive(value: boolean) {
      if (disposed || failure || adActive === value) return;
      adActive = value;
      // React commits the target input and audio gates before the provider callback returns.
      synchronize(emit);
    },
    dispose() {
      disposed = true;
      document.removeEventListener("visibilitychange", emit);
      window.removeEventListener("focus", focus);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pagehide", blur);
      window.removeEventListener("pageshow", pageShow);
      changes.clear(); pauses.clear(); resumes.clear(); audio.clear();
    },
  };
}
