import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import {gameDistributionRuntime} from "./gameDistributionSdk";

/** Local progress is target-scoped; it is not a GameDistribution identity or cloud save. */
export function createGameDistributionSession() {
  const runtime = gameDistributionRuntime();
  let active = true;
  let loaded = false;
  let savedData = "";
  const resumeWaiters = new Set<() => void>();
  const assertActive = () => { if (!active) throw new Error("gamedistribution-session-retired"); };
  const subscribe = (callback: () => void) => runtime.subscribe(() => { if (active) callback(); });
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() {},
    gameReady() {},
    async loadData() {
      assertActive();
      if (!loaded) {
        savedData = localStorage.getItem("riddle-quest:gamedistribution:save:v1") ?? "";
        loaded = true;
      }
      return savedData;
    },
    async saveData(data) {
      assertActive();
      localStorage.setItem("riddle-quest:gamedistribution:save:v1", data);
      savedData = data;
      loaded = true;
    },
    async getLanguage() { return navigator.language || "en"; },
    isAudioEnabled: () => active && !runtime.paused(),
    onAudioEnabledChange(callback) { return subscribe(() => callback(!runtime.paused())); },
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
    async onNaturalBreak() {
      assertActive();
      await runtime.requestInterstitial();
      assertActive();
      if (runtime.paused()) await new Promise<void>(resolve => {
        const finish = () => { unsubscribe(); resumeWaiters.delete(finish); resolve(); };
        const unsubscribe = runtime.subscribe(() => { if (!active || !runtime.paused()) finish(); });
        resumeWaiters.add(finish);
      });
      assertActive();
    },
    retire() { active = false; for (const resume of resumeWaiters) resume(); },
  };
}
