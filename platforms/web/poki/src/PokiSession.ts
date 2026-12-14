import type {LocalGameCompletion} from "../../../../src/gameplay/components/local/LocalGameApp";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import {validPokiUser, type PokiSdk, type PokiUser} from "./pokiSdk";

export type PokiSessionState = Readonly<{
  memoryOnly: boolean; user: PokiUser | null; accountsAvailable: boolean;
  userPaused: boolean; adPending: boolean; authPending: boolean; gameplayActive: boolean;
}>;
const SAVE_KEY = "riddle-quest:poki:save:v1";
type Round = {id: number; level: string; started: boolean; completed: boolean};

/** One page owns native lifecycle and the SDK's synchronized browser-storage namespace. */
export function createPokiSession(native: PokiSdk | null) {
  let alive = true;
  let loaded = false;
  let ready = false;
  let memory = "";
  let desiredGameplay = false;
  let firstInput = false;
  let reportedPlaying = false;
  let everPlayed = false;
  let hidden = document.visibilityState !== "visible";
  let paused = hidden;
  let pendingAd: Promise<boolean> | undefined;
  let round: Round | null = null;
  const measures: [string, string, string][] = [];
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();
  const stateListeners = new Set<() => void>();
  const media = new Map<HTMLMediaElement, boolean>();
  let state: PokiSessionState = {memoryOnly: false, user: null, accountsAvailable: false,
    userPaused: false, adPending: false, authPending: false, gameplayActive: false};
  const update = (patch: Partial<PokiSessionState>): void => {
    state = {...state, ...patch};
    for (const listener of stateListeners) listener();
  };
  const current = (): void => { if (!alive) throw new Error("poki-session-retired"); };
  const mute = (): void => {
    for (const element of document.querySelectorAll<HTMLMediaElement>("audio,video")) {
      if (!media.has(element)) media.set(element, element.muted);
      element.muted = true;
    }
  };
  const restoreAudio = (): void => { for (const [element, muted] of media) element.muted = muted; media.clear(); };
  const measure = (category: string, what: string, action: string): void => {
    if (!native?.measure || !alive) return;
    if (!ready || state.adPending || paused) { measures.push([category, what, action]); return; }
    try { native.measure(category, what, action); } catch { /* Optional telemetry never changes a save. */ }
  };
  const sync = (): void => {
    const nextPaused = !alive || hidden || state.userPaused || state.adPending || state.authPending;
    const playing = ready && desiredGameplay && firstInput && !nextPaused;
    if (reportedPlaying && !playing) {
      // Stop is emitted before entering an ad; no SDK event is sent during playback.
      if (!state.adPending) { try { native?.gameplayStop(); } catch {} }
      reportedPlaying = false;
    }
    if (paused !== nextPaused) {
      paused = nextPaused;
      if (paused) mute(); else restoreAudio();
      for (const listener of audioListeners) listener(!paused);
      for (const listener of paused ? pauseListeners : resumeListeners) listener();
    }
    if (playing && !reportedPlaying) {
      reportedPlaying = true; everPlayed = true;
      try { native?.gameplayStart(); } catch {}
      if (round && !round.started) { round.started = true; measure("level", round.level, "start"); }
    }
    if (ready && !paused && !state.adPending) for (const args of measures.splice(0)) measure(...args);
  };
  const input = (event: Event): void => { if (!alive || !event.isTrusted || state.adPending || state.authPending) return; firstInput = true; sync(); };
  const visibility = (): void => { hidden = document.visibilityState !== "visible"; sync(); };
  const hide = (): void => { hidden = true; sync(); };
  const show = (): void => { hidden = document.visibilityState !== "visible"; sync(); };
  const mediaPlay = (): void => { if (paused) mute(); };
  const preventScroll = (event: KeyboardEvent): void => {
    const interactive = event.target instanceof Element && event.target.closest("button,input,textarea,select,a[href],summary,[role=button],[contenteditable=true]");
    if (["ArrowDown", "ArrowUp", " "].includes(event.key) && !interactive) event.preventDefault();
    if (event.key === "Escape" && desiredGameplay && !state.adPending && !state.authPending) {
      event.preventDefault();
      if (state.userPaused) void resume(); else { update({userPaused: true}); sync(); }
    }
  };
  document.addEventListener("pointerdown", input, true);
  document.addEventListener("keydown", input, true);
  document.addEventListener("keydown", preventScroll);
  document.addEventListener("visibilitychange", visibility);
  document.addEventListener("play", mediaPlay, true);
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
  const observeSave = (data: string): void => {
    try {
      const value = JSON.parse(data) as {activeGame?: {sessionRevision?: number; mode?: string; dailyDate?: string}; progression?: {classicIndex?: number}};
      const active = value.activeGame;
      if (active && Number.isSafeInteger(active.sessionRevision) && active.sessionRevision !== round?.id) {
        const level = active.mode === "daily" && /^\d{4}-\d{2}-\d{2}$/.test(active.dailyDate ?? "")
          ? `daily-${active.dailyDate}` : `classic-${(value.progression?.classicIndex ?? 0) + 1}`;
        round = {id: active.sessionRevision!, level, started: false, completed: false};
      }
    } catch { /* The shared authority owns save validation; telemetry reads only non-sensitive identifiers. */ }
  };
  const breakFor = (rewarded: boolean): Promise<boolean> => {
    if (pendingAd) return Promise.resolve(false);
    if (!alive || hidden || state.authPending || !ready || !native ||
      typeof (rewarded ? native.rewardedBreak : native.commercialBreak) !== "function") return Promise.resolve(false);
    if (reportedPlaying) { try { native.gameplayStop(); } catch {} reportedPlaying = false; }
    update({adPending: true}); sync();
    pendingAd = Promise.resolve().then(() => rewarded ? native.rewardedBreak(mute) : native.commercialBreak(mute).then(() => false))
      .then(success => alive && success === true).catch(() => false).finally(() => {
        pendingAd = undefined;
        update({adPending: false}); sync();
      });
    return pendingAd;
  };
  async function resume(): Promise<void> {
    if (!alive || !state.userPaused || state.adPending || state.authPending) return;
    await breakFor(false);
    if (!alive) return;
    update({userPaused: false}); sync();
  }
  const port: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() {},
    gameReady() {
      if (!alive || ready) return;
      ready = true;
      try { native?.movePill?.(0, 0); } catch {}
      try { native?.gameLoadingFinished(); } catch {}
      sync();
      if (native?.getUser) void Promise.resolve().then(() => native.getUser!()).then(user => {
        if (alive) update({user: validPokiUser(user), accountsAvailable: true});
      }).catch(() => undefined);
    },
    async loadData() {
      current();
      if (!loaded) {
        try { memory = window.localStorage.getItem(SAVE_KEY) ?? ""; }
        catch { update({memoryOnly: true}); }
        loaded = true; observeSave(memory);
      }
      return memory;
    },
    async saveData(data) {
      current(); if (!loaded) throw new Error("poki-save-before-load");
      memory = data;
      if (!state.memoryOnly) { try { window.localStorage.setItem(SAVE_KEY, data); } catch { update({memoryOnly: true}); } }
      observeSave(data);
    },
    async getLanguage() { return navigator.language || "en"; },
    isAudioEnabled: () => !paused,
    onAudioEnabledChange(listener) { audioListeners.add(listener); return () => { audioListeners.delete(listener); }; },
    onPause(listener) { pauseListeners.add(listener); if (paused) listener(); return () => { pauseListeners.delete(listener); }; },
    onResume(listener) { resumeListeners.add(listener); return () => { resumeListeners.delete(listener); }; },
    logError() {}, logWarning() {},
  };
  return {
    sdk: port,
    getSnapshot: () => state,
    subscribe(listener: () => void) { stateListeners.add(listener); return () => { stateListeners.delete(listener); }; },
    onGameplayActivityChange(active: boolean) { desiredGameplay = active; update({gameplayActive: active}); sync(); },
    onCompletionCommitted(completion: LocalGameCompletion) {
      if (!round || round.completed || !round.started) return;
      round.completed = true; measure("level", round.level, completion.kind === "win" ? "complete" : "fail");
    },
    async beforeStartRound() { current(); if (everPlayed) await breakFor(false); current(); },
    rewardedHint() { measure("rewarded", "hint", "interact"); return breakFor(true); },
    rewardOfferVisible() { measure("rewarded", "hint", "visible"); },
    canReward: Boolean(native && typeof native.rewardedBreak === "function"),
    pause() { if (!alive || !desiredGameplay || state.adPending || state.authPending) return; update({userPaused: true}); sync(); },
    resume,
    async login() {
      current(); if (!state.accountsAvailable || state.user || !native?.login || state.adPending || state.authPending) return;
      update({authPending: true}); sync();
      try { await native.login(); if (alive) window.location.reload(); }
      finally { if (alive) { update({authPending: false}); sync(); } }
    },
    dailyInvitation(today: string): boolean {
      if (!native?.getURLParam) return false;
      try { return native.getURLParam("mode") === "daily" && native.getURLParam("day") === today; } catch { return false; }
    },
    async shareDaily(today: string): Promise<string | null> {
      current(); if (!native?.shareableURL || state.adPending || state.authPending || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return null;
      const result = await native.shareableURL({mode: "daily", day: today}); current();
      const url = new URL(result);
      if (url.protocol !== "https:" || url.username || url.password ||
        !(url.hostname === "poki.com" || url.hostname.endsWith(".poki.com"))) return null;
      return url.href;
    },
    canShare: Boolean(native?.shareableURL),
    retire() {
      if (!alive) return;
      alive = false; sync();
      document.removeEventListener("pointerdown", input, true); document.removeEventListener("keydown", input, true);
      document.removeEventListener("keydown", preventScroll); document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("play", mediaPlay, true); window.removeEventListener("pagehide", hide); window.removeEventListener("pageshow", show);
    },
  };
}
export type PokiSession = ReturnType<typeof createPokiSession>;
