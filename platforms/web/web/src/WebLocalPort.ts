import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";

export function createWebLocalPort() {
  let adActive = false;
  let focused = document.hasFocus();
  const pauses = new Set<() => void>();
  const resumes = new Set<() => void>();
  const audio = new Set<(enabled: boolean) => void>();
  const paused = () => adActive || !focused || document.visibilityState !== "visible";
  const emit = () => {
    const isPaused = paused();
    document.querySelector<HTMLElement>("[data-youtube-playable-root]")?.toggleAttribute("inert", isPaused);
    // The current local client is silent; keep the provider audio contract honest.
    for (const callback of audio) callback(false);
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
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: false,
    firstFrameReady() {}, gameReady() {},
    async loadData() { return localStorage.getItem("riddle-quest:web:save:v1") ?? ""; },
    async saveData(value) { localStorage.setItem("riddle-quest:web:save:v1", value); },
    async getLanguage() { return navigator.language || "en"; },
    isAudioEnabled: () => false,
    onAudioEnabledChange(callback) { audio.add(callback); callback(false); return () => { audio.delete(callback); }; },
    onPause(callback) { const cleanup = subscribe(pauses, callback); if (paused()) callback(); return cleanup; },
    onResume: callback => subscribe(resumes, callback),
    logError() {}, logWarning() {},
  };
  return {sdk, isPaused: paused, setAdActive(value: boolean) {
    adActive = value;
    // These effects run in Google's beforeAd callback, before an ad may render.
    if (value) {
      for (const media of document.querySelectorAll<HTMLMediaElement>("audio,video")) { media.muted = true; media.pause(); }
    }
    emit();
  }};
}
