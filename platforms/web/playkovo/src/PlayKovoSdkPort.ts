import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import {playKovoRuntime} from "./playKovoSdk";

/** Local progress is target-scoped; it is not a PlayKovo account or cloud save. */
export function createPlayKovoSession() {
  const runtime = playKovoRuntime();
  let active = true;
  const assertActive = () => { if (!active) throw new Error("playkovo-session-retired"); };
  const subscribe = (callback: () => void) => runtime.subscribe(() => { if (active) callback(); });
  const audible = () => active && !runtime.paused() && !runtime.muted();
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() {},
    gameReady() { runtime.loadingFinished(); },
    async loadData() { assertActive(); return localStorage.getItem("riddle-quest:playkovo:save:v1") ?? ""; },
    async saveData(data) { assertActive(); localStorage.setItem("riddle-quest:playkovo:save:v1", data); },
    async getLanguage() { return navigator.language || "en"; },
    isAudioEnabled: audible,
    onAudioEnabledChange(callback) { return subscribe(() => callback(audible())); },
    onPause(callback) {
      if (runtime.paused()) callback();
      return subscribe(() => { if (runtime.paused()) callback(); });
    },
    onResume(callback) { return subscribe(() => { if (!runtime.paused()) callback(); }); },
    logError() {},
    logWarning() {},
  };
  return {
    sdk,
    onGameplayActivityChange(playing: boolean) { if (active) runtime.gameplay(playing); },
    retire() { active = false; },
  };
}
