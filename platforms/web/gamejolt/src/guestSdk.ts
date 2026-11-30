import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";

export function createGameJoltGuestSdk(): YouTubeSdkPort {
  const key = "riddle-quest:gamejolt:guest:v1";
  return {
    inPlayablesEnvironment: true, firstFrameReady() {}, gameReady() {},
    async loadData() {return localStorage.getItem(key) ?? "";},
    async saveData(value) {localStorage.setItem(key, value);},
    async getLanguage() {return navigator.language || "en";},
    isAudioEnabled: () => document.visibilityState === "visible",
    onAudioEnabledChange(callback) {
      const changed = () => callback(document.visibilityState === "visible");
      document.addEventListener("visibilitychange", changed);
      return () => document.removeEventListener("visibilitychange", changed);
    },
    onPause(callback) {
      const changed = () => {if (document.visibilityState !== "visible") callback();};
      document.addEventListener("visibilitychange", changed); window.addEventListener("pagehide", callback);
      return () => {document.removeEventListener("visibilitychange", changed); window.removeEventListener("pagehide", callback);};
    },
    onResume(callback) {
      const changed = () => {if (document.visibilityState === "visible") callback();};
      document.addEventListener("visibilitychange", changed); window.addEventListener("pageshow", changed);
      return () => {document.removeEventListener("visibilitychange", changed); window.removeEventListener("pageshow", changed);};
    },
    logError() {}, logWarning() {},
  };
}
