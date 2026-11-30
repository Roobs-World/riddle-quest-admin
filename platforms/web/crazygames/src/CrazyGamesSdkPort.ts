import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LocalGameCompletion, LocalGameProgress} from "../../../../src/gameplay/components/local/LocalGameApp";
import type {CrazyGamesApi, CrazyGamesSettings} from "./crazyGamesSdk";

const SAVE_KEY = "riddle-quest:progress:v1";

/** Owns one account generation. Retired sessions cannot save into a new SDK account. */
export function createCrazyGamesSession(api: CrazyGamesApi) {
  let active = true;
  let loaded = false;
  let ready = false;
  let gameplayWanted = false;
  let gameplayReported = false;
  let adPending = false;
  let adPlaying = false;
  let authPending = false;
  let background = document.visibilityState !== "visible";
  let paused = background;
  let settings = api.game.settings;
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();
  const assertCurrent = () => { if (!active) throw new Error("crazygames-session-retired"); };
  const audioEnabled = () => active && !background && !adPlaying && !authPending && settings.muteAudio !== true;
  const publishState = () => {
    const nextPaused = !active || background || adPending || authPending;
    if (paused !== nextPaused) {
      paused = nextPaused;
      for (const callback of paused ? pauseListeners : resumeListeners) callback();
    }
    for (const callback of audioListeners) callback(audioEnabled());
  };
  const reportGameplay = () => {
    // CrazyGames owns focus/visibility reporting; only real game/modal boundaries emit these events.
    const playing = active && ready && gameplayWanted && !adPending && !authPending;
    if (playing === gameplayReported) return;
    gameplayReported = playing;
    try { if (playing) api.game.gameplayStart(); else api.game.gameplayStop(); } catch { /* Telemetry cannot undo progress. */ }
  };
  const visibility = () => { background = document.visibilityState !== "visible"; publishState(); };
  const pageHide = () => { background = true; publishState(); };
  const settingsChanged = (next: CrazyGamesSettings) => { settings = next; publishState(); };
  api.game.addSettingsChangeListener(settingsChanged);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", pageHide);
  window.addEventListener("pageshow", visibility);
  try { api.game.loadingStart(); } catch { /* Loading telemetry does not own gameplay. */ }

  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() {},
    gameReady() {
      if (!active || ready) return;
      ready = true;
      try { api.game.loadingStop(); } catch { /* Loading telemetry does not own gameplay. */ }
      reportGameplay();
    },
    async loadData() {
      assertCurrent();
      const data = api.data.getItem(SAVE_KEY);
      if (data !== null && typeof data !== "string") throw new Error("crazygames-invalid-save");
      loaded = true;
      return data ?? "";
    },
    async saveData(data) {
      assertCurrent();
      if (!loaded) throw new Error("crazygames-save-before-load");
      if (new TextEncoder().encode(data).byteLength > 950_000) throw new Error("crazygames-save-limit");
      api.data.setItem(SAVE_KEY, data);
    },
    async getLanguage() { assertCurrent(); return api.user.systemInfo?.locale || navigator.language || "en"; },
    isAudioEnabled: audioEnabled,
    onAudioEnabledChange(callback) { audioListeners.add(callback); callback(audioEnabled()); return () => { audioListeners.delete(callback); }; },
    onPause(callback) { pauseListeners.add(callback); if (paused) callback(); return () => { pauseListeners.delete(callback); }; },
    onResume(callback) { resumeListeners.add(callback); return () => { resumeListeners.delete(callback); }; },
    logError() {},
    logWarning() {},
  };
  return {
    sdk,
    retire() {
      if (!active) return;
      active = false;
      reportGameplay();
      if (!ready) { try { api.game.loadingStop(); } catch { /* Balance an interrupted load. */ } }
      try { api.game.clearGameContext(); } catch { /* Optional support context. */ }
      publishState();
      api.game.removeSettingsChangeListener(settingsChanged);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pageHide);
      window.removeEventListener("pageshow", visibility);
      pauseListeners.clear(); resumeListeners.clear(); audioListeners.clear();
    },
    onGameplayActivityChange(playing: boolean) { if (!active) return; gameplayWanted = playing; reportGameplay(); },
    onProgressCommitted(progress: LocalGameProgress) {
      if (!active) return;
      try {
        if (Number.isInteger(progress.classicCompleted) && progress.classicCompleted >= 0 && progress.classicTotal > 0) {
          api.game.reportGameCompletedPercentage(Math.min(100, Math.floor(progress.classicCompleted / progress.classicTotal * 100)));
        }
        if (progress.mode) api.game.setGameContext({mode: progress.mode, classicLevel: progress.classicCompleted + 1, locale: progress.locale});
        else api.game.clearGameContext();
      } catch { /* Optional telemetry is never save authority. */ }
    },
    async login() {
      if (!active || adPending || authPending || background || api.game.isOfflineMode || !api.user.isUserAccountAvailable) return;
      authPending = true;
      reportGameplay(); publishState();
      try { await api.user.showAuthPrompt(); }
      finally { authPending = false; if (active) { publishState(); reportGameplay(); } }
    },
    onCompletionCommitted(completion: LocalGameCompletion) {
      if (!active || adPending || authPending || background) return;
      gameplayWanted = false;
      reportGameplay();
      if (completion.kind === "win" && (completion.newlyUnlockedAchievementIds?.length ?? 0) > 0) {
        try { api.game.happytime(); } catch { /* Celebration is optional. */ }
      }
      if (completion.kind === "skip" || api.game.isOfflineMode) return;
      adPending = true;
      publishState();
      let ended = false;
      const end = () => {
        if (ended) return;
        ended = true;
        adPending = false;
        adPlaying = false;
        if (active) { publishState(); reportGameplay(); }
      };
      try {
        api.ad.requestAd("midgame", {
          adStarted() { if (!ended && active) { adPlaying = true; publishState(); reportGameplay(); } },
          adFinished: end,
          adError: end,
        });
      } catch { end(); }
    },
  };
}

export type CrazyGamesSession = ReturnType<typeof createCrazyGamesSession>;
