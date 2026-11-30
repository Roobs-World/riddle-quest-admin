import type {LocalGameCompletion} from "../../../../src/gameplay/components/local/LocalGameApp";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";

type AuthResult = Readonly<{
  success: boolean;
  code: number;
  user?: Readonly<{id: string}> | null;
}>;
/** Public v3 contract. Tokens and backend features are deliberately not consumed. */
type GamePixRuntime = Readonly<{
  lifecycle: Readonly<{
    loading(percentage: number): number | string;
    loaded(): Promise<unknown>;
    gameStart(): boolean;
  }>;
  events: Readonly<{
    on(event: "pause" | "resume", callback: () => void): () => void;
    on(event: "authChanged", callback: (auth: AuthResult) => void): () => void;
  }>;
  ads: Readonly<{interstitial(): Promise<Readonly<{success: boolean; message?: string}>>}>;
  happyMoment(type?: string): void;
  sadMoment(type?: string): null;
  lang(): string;
  user: Readonly<{getUser(): Promise<AuthResult>}>;
}>;
declare global {
  interface Window {
    GamePix?: GamePixRuntime;
    GamePixConfig?: Readonly<{lifecycle: "manual"}>;
  }
}
export type GamePixSdkPort = YouTubeSdkPort & Readonly<{
  onGameplayActivityChange(active: boolean): void;
  reportCompletion(completion: LocalGameCompletion): void;
  beforeResultDismiss(): Promise<void>;
}>;
const saveKey = "riddle-quest:gamepix:save:v1";
const scopeOf = (auth: AuthResult): string | undefined => {
  if (auth.success && auth.code === 200 && typeof auth.user?.id === "string" && auth.user.id) return `user:${auth.user.id}`;
  if (!auth.success && (auth.code === 401 || auth.code === 404)) return "guest";
  return undefined;
};

/** The SDK script must execute before this adapter can read synchronized storage. */
export function createGamePixSdkPort(): GamePixSdkPort {
  const sdk = window.GamePix;
  if (!sdk || window.GamePixConfig?.lifecycle !== "manual") throw new Error("gamepix-sdk-missing");
  let retired = false;
  let saveLoaded = false;
  let hostPaused = false;
  let hidden = document.visibilityState !== "visible";
  let readinessPending = false;
  let paused = hidden;
  let ready = false;
  let loadingStarted = false;
  let readyPromise: Promise<void> | undefined;
  let gameplayActive = false;
  let gameplayReported = false;
  let pendingAd: Promise<void> | undefined;
  let authScope: string | undefined;
  let authRevision = 0;
  const pendingMoments: {happy: boolean; type: string}[] = [];
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();
  const assertCurrent = (): void => {
    if (retired) throw new Error("gamepix-session-retired");
  };
  const reportGameplay = (): void => {
    if (retired || !ready || paused || !gameplayActive || gameplayReported) return;
    sdk.lifecycle.gameStart();
    gameplayReported = true;
  };
  const reportMoments = (): void => {
    if (retired || !ready || paused) return;
    for (const moment of pendingMoments.splice(0)) {
      try {
        if (moment.happy) sdk.happyMoment(moment.type);
        else sdk.sadMoment(moment.type);
      } catch { /* Optional telemetry cannot invalidate a saved result or resume. */ }
    }
  };
  const syncLifecycle = (): void => {
    const nextPaused = retired || hostPaused || hidden || readinessPending;
    if (paused === nextPaused) return;
    paused = nextPaused;
    // Shared presentation and authority listeners apply mute/input changes synchronously.
    for (const callback of audioListeners) callback(!paused);
    for (const callback of paused ? pauseListeners : resumeListeners) callback();
    reportGameplay();
    reportMoments();
  };
  sdk.events.on("pause", () => { hostPaused = true; syncLifecycle(); });
  sdk.events.on("resume", () => { hostPaused = false; syncLifecycle(); });
  document.addEventListener("visibilitychange", () => {
    hidden = document.visibilityState !== "visible";
    syncLifecycle();
  });
  window.addEventListener("pagehide", () => { hidden = true; syncLifecycle(); });
  window.addEventListener("pageshow", () => { hidden = document.visibilityState !== "visible"; syncLifecycle(); });
  sdk.events.on("authChanged", (auth) => {
    authRevision += 1;
    const nextScope = scopeOf(auth);
    if (nextScope === undefined && !saveLoaded) return;
    if (nextScope === undefined || (authScope !== undefined && authScope !== nextScope) || (authScope === undefined && saveLoaded)) {
      // Never write an old in-memory save into storage after the host changes account.
      retired = true;
      syncLifecycle();
      window.location.reload();
      return;
    }
    authScope = nextScope;
  });
  const initialAuthRevision = authRevision;
  const identityReady = Promise.resolve().then(() => sdk.user.getUser()).then((auth) => {
    if (authRevision === initialAuthRevision) authScope = scopeOf(auth);
  }).catch(() => undefined);

  const ensureReady = (): Promise<void> => {
    if (readyPromise) return readyPromise;
    assertCurrent();
    sdk.lifecycle.loading(100);
    readinessPending = true;
    syncLifecycle();
    readyPromise = Promise.resolve().then(() => sdk.lifecycle.loaded()).then(() => {
      assertCurrent();
      ready = true;
    }).finally(() => {
      readinessPending = false;
      syncLifecycle();
    });
    return readyPromise;
  };

  return {
    inPlayablesEnvironment: true,
    firstFrameReady() {
      assertCurrent();
      if (loadingStarted) return;
      loadingStarted = true;
      sdk.lifecycle.loading(0);
    },
    gameReady() { void ensureReady().catch(() => undefined); },
    async loadData() {
      await identityReady;
      assertCurrent();
      const data = window.localStorage.getItem(saveKey) ?? "";
      saveLoaded = true;
      sdk.lifecycle.loading(40);
      return data;
    },
    async saveData(data) {
      assertCurrent();
      if (!saveLoaded) throw new Error("gamepix-save-before-load");
      window.localStorage.setItem(saveKey, data);
    },
    async getLanguage() { assertCurrent(); return sdk.lang() || "en"; },
    isAudioEnabled: () => !paused,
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
    onGameplayActivityChange(active) {
      gameplayActive = active;
      reportGameplay();
    },
    reportCompletion(completion) {
      if (retired || !saveLoaded) return;
      pendingMoments.push({happy: completion.kind === "win", type: completion.kind === "win"
        ? completion.mode === "daily" ? "daily_complete" : "level_complete"
        : completion.kind === "skip" ? "riddle_skipped" : "level_failed"});
      reportMoments();
    },
    beforeResultDismiss() {
      if (pendingAd) return pendingAd;
      if (retired || paused || !saveLoaded) return Promise.resolve();
      pendingAd = (async () => {
        await ensureReady();
        if (retired || paused) return;
        // The SDK owns pause/resume; success is never interpreted as a reward.
        await sdk.ads.interstitial();
      })().catch(() => undefined).finally(() => { pendingAd = undefined; });
      return pendingAd;
    },
    logError() {},
    logWarning() {},
  };
}
