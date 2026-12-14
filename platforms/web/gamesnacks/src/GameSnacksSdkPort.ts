import type {YouTubeResult} from "../../../../src/gameplay/local/types";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";

/** The provider injects this SDK; the game must never load its own ad tag. */
type GameSnacksRuntime = Readonly<{
  audio: Readonly<{
    // The reference specifies a method; its published example also uses a property.
    isEnabled: boolean | (() => boolean);
    subscribe(callback: (enabled: boolean) => void): void;
  }>;
  game: Readonly<{
    firstFrameReady(): void;
    ready(): void;
    gameOver(): void;
    levelComplete(level: number): void;
    onPause(callback: () => void): void;
    onResume(callback: () => void): void;
  }>;
  score: Readonly<{update(score: number): void}>;
  ad: Readonly<{
    break(options: Readonly<{
      type: "browse";
      name: string;
      beforeAd(): void;
      afterAd(): void;
      adBreakDone(): void;
    }>): void;
  }>;
  storage: Readonly<{
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
  }>;
}>;

declare global {
  interface Window { GameSnacks?: GameSnacksRuntime; }
}
export type GameSnacksSdkPort = YouTubeSdkPort & Readonly<{
  reportCompletion(completion: Readonly<{kind: YouTubeResult["kind"]; mode: YouTubeResult["mode"];
    totalWins: number; highestClassicLevel: number; bestDailyStreak: number}>): void;
  beforeResultDismiss(): Promise<void>;
}>;
const saveKey = "riddle-quest-save-v1";

/** One provider subscription per page; React listeners can unsubscribe on remount. */
export function createGameSnacksSdkPort(): GameSnacksSdkPort {
  const sdk = globalThis.window.GameSnacks;
  if (!sdk) throw new Error("gamesnacks-sdk-missing");
  let loaded = false;
  let firstFrameReported = false;
  let readyReported = false;
  let hostPaused = false;
  let adShowing = false;
  let paused = false;
  let lastScore: number | undefined;
  let pendingBreak: Promise<void> | undefined;
  const audioListeners = new Set<(enabled: boolean) => void>();
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const providerAudio = (): boolean => typeof sdk.audio.isEnabled === "function"
    ? sdk.audio.isEnabled() : sdk.audio.isEnabled;
  const audioEnabled = (): boolean => !adShowing && !hostPaused && providerAudio();
  const emitAudio = (): void => { for (const callback of audioListeners) callback(audioEnabled()); };
  const syncLifecycle = (): void => {
    const nextPaused = hostPaused || adShowing;
    // Audio and authority input pause are synchronous before the provider displays an ad.
    emitAudio();
    if (paused === nextPaused) return;
    paused = nextPaused;
    for (const callback of paused ? pauseListeners : resumeListeners) callback();
  };
  sdk.audio.subscribe(emitAudio);
  sdk.game.onPause(() => { hostPaused = true; syncLifecycle(); });
  sdk.game.onResume(() => { hostPaused = false; syncLifecycle(); });

  return {
    inPlayablesEnvironment: true,
    firstFrameReady() {
      if (firstFrameReported) return;
      sdk.game.firstFrameReady();
      firstFrameReported = true;
    },
    gameReady() {
      if (readyReported || paused) return;
      sdk.game.ready();
      readyReported = true;
    },
    async loadData() {
      const data = sdk.storage.getItem(saveKey) ?? "";
      loaded = true;
      return data;
    },
    async saveData(data) {
      if (!loaded) throw new Error("gamesnacks-save-before-load");
      if (new TextEncoder().encode(data).byteLength >= 3 * 1024 * 1024) {
        throw new Error("gamesnacks-save-too-large");
      }
      sdk.storage.setItem(saveKey, data);
    },
    async getLanguage() { return globalThis.navigator.language || "en"; },
    isAudioEnabled: audioEnabled,
    onAudioEnabledChange(callback) {
      audioListeners.add(callback);
      return () => { audioListeners.delete(callback); };
    },
    onPause(callback) {
      pauseListeners.add(callback);
      if (paused) callback();
      return () => { pauseListeners.delete(callback); };
    },
    onResume(callback) {
      resumeListeners.add(callback);
      return () => { resumeListeners.delete(callback); };
    },
    reportCompletion(completion) {
      if (!loaded || !readyReported) return;
      if (completion.kind === "win") {
        if (Number.isSafeInteger(completion.totalWins) && completion.totalWins > 0 && lastScore !== completion.totalWins) {
          try { sdk.score.update(completion.totalWins); lastScore = completion.totalWins; }
          catch { /* Optional platform reporting cannot invalidate a committed save. */ }
        }
        // Classic victories advance an ordered one-based index; daily puzzles are unordered.
        sdk.game.levelComplete(completion.mode === "classic" ? completion.highestClassicLevel : 0);
      } else {
        // Loss and explicit skip both end a round without solving its riddle.
        sdk.game.gameOver();
      }
    },
    beforeResultDismiss() {
      if (pendingBreak) return pendingBreak;
      if (!readyReported || paused) return Promise.resolve();
      let finish!: () => void;
      const request = new Promise<void>((resolve) => { finish = resolve; });
      pendingBreak = request;
      let finished = false;
      const complete = (): void => {
        if (finished) return;
        finished = true;
        adShowing = false;
        pendingBreak = undefined;
        syncLifecycle();
        finish();
      };
      try {
        sdk.ad.break({
          type: "browse",
          name: "riddle-results-to-menu",
          beforeAd() {
            if (finished) return;
            adShowing = true;
            syncLifecycle();
          },
          // Resume from the final callback, including no-fill and frequency-capped outcomes.
          afterAd() {},
          adBreakDone: complete,
        });
      } catch { complete(); }
      return request;
    },
    logError: () => {},
    logWarning: () => {},
  };
}
