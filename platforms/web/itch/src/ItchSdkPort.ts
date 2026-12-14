import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";

export const ITCH_SAVE_KEY = "riddle-quest:itch:save:v1";

/** Browser-local storage and lifecycle; itch.io does not supply an identity or save SDK. */
export function createItchSdkPort(): YouTubeSdkPort {
  const visible = () => document.visibilityState === "visible";
  return {
    inPlayablesEnvironment: false,
    firstFrameReady() {},
    gameReady() {},
    async loadData() {
      return window.localStorage.getItem(ITCH_SAVE_KEY) ?? "";
    },
    async saveData(data) {
      window.localStorage.setItem(ITCH_SAVE_KEY, data);
    },
    async getLanguage() {
      return navigator.language || "en";
    },
    isAudioEnabled: visible,
    onAudioEnabledChange(callback) {
      const changed = () => callback(visible());
      const hidden = () => callback(false);
      document.addEventListener("visibilitychange", changed);
      window.addEventListener("blur", hidden);
      window.addEventListener("focus", changed);
      window.addEventListener("pagehide", hidden);
      window.addEventListener("pageshow", changed);
      return () => {
        document.removeEventListener("visibilitychange", changed);
        window.removeEventListener("blur", hidden);
        window.removeEventListener("focus", changed);
        window.removeEventListener("pagehide", hidden);
        window.removeEventListener("pageshow", changed);
      };
    },
    onPause(callback) {
      const hidden = () => { if (!visible()) callback(); };
      document.addEventListener("visibilitychange", hidden);
      window.addEventListener("blur", callback);
      window.addEventListener("pagehide", callback);
      hidden();
      return () => {
        document.removeEventListener("visibilitychange", hidden);
        window.removeEventListener("blur", callback);
        window.removeEventListener("pagehide", callback);
      };
    },
    onResume(callback) {
      const resume = () => { if (visible()) callback(); };
      document.addEventListener("visibilitychange", resume);
      window.addEventListener("focus", resume);
      window.addEventListener("pageshow", resume);
      return () => {
        document.removeEventListener("visibilitychange", resume);
        window.removeEventListener("focus", resume);
        window.removeEventListener("pageshow", resume);
      };
    },
    logError() {},
    logWarning() {},
  };
}
