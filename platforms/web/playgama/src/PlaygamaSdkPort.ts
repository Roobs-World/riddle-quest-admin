import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LocalCompletionCommitted as LocalGameCompletion} from "../../../../src/app/services/localHostServices";
import {readPlaygamaIdentity, verifyPlaygamaIdentity, type PlaygamaBridge} from "./playgamaSdk";

const readyBridges = new WeakSet<PlaygamaBridge>();
const MAX_SAVE_BYTES = 1_000_000;

/** One immutable player owns the game session. Bridge owns storage persistence and cloud synchronization. */
export function createPlaygamaSession(bridge: PlaygamaBridge, onFatal: () => void) {
  const identity = readPlaygamaIdentity(bridge);
  const saveKey = `riddle-quest:playgama:save:v1:${identity.key}`;
  const muteKey = `riddle-quest:playgama:muted:v1:${identity.key}`;
  let active = true, loaded = false, fatal = false, checking = false, adPending = false, adEligible = false;
  let muted = true;
  let muteWrites: Promise<void> = Promise.resolve();
  let desiredGameplay = false, reportedGameplay = false;
  let verification: Promise<void> | undefined;
  let adResolve: (() => void) | undefined;
  let adTimer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const current = () => {
    if (!active || fatal) return false;
    try { return readPlaygamaIdentity(bridge).key === identity.key; } catch { return false; }
  };
  const paused = () => !current() || checking || adPending || bridge.platform.isPaused || document.visibilityState !== "visible";
  const audioEnabled = () => loaded && !paused() && bridge.platform.isAudioEnabled;
  const assertCurrent = () => { if (!current()) throw new Error("playgama-session-retired"); };
  const message = (value: Parameters<PlaygamaBridge["platform"]["sendMessage"]>[0], world?: string) => {
    try { void bridge.platform.sendMessage(value, world ? {world} : undefined).catch(() => {}); } catch { /* Lifecycle reporting never grants game rewards. */ }
  };
  const updateGameplay = () => {
    const value = desiredGameplay && loaded && !paused();
    if (reportedGameplay === value) return;
    reportedGameplay = value;
    message(value ? "gameplay_started" : "gameplay_stopped");
  };
  const publish = () => { updateGameplay(); for (const listener of listeners) listener(); };
  const fail = () => {
    if (!active || fatal) return;
    fatal = true; publish(); onFatal();
  };
  const verify = (): Promise<void> => {
    if (!current()) { fail(); return Promise.reject(new Error("playgama-session-retired")); }
    if (verification) return verification;
    verification = Promise.race([
      verifyPlaygamaIdentity(bridge, identity),
      new Promise<never>((_resolve, reject) => { verifyTimeout = setTimeout(() => reject(new Error("playgama-identity-timeout")), 15_000); }),
    ]).then(() => { assertCurrent(); }).catch(error => { fail(); throw error; }).finally(() => { clearTimeout(verifyTimeout); verification = undefined; });
    return verification;
  };
  let verifyTimeout: ReturnType<typeof setTimeout> | undefined;
  const focus = () => {
    if (!active || fatal || checking || document.visibilityState !== "visible") return;
    checking = true; publish();
    void verify().then(() => { checking = false; publish(); }).catch(fail);
  };
  const visibility = () => { publish(); if (document.visibilityState === "visible") focus(); };
  const pauseChanged = () => publish();
  const audioChanged = () => publish();
  const adChanged = (value: unknown) => {
    if (!active) return;
    if (value === "loading" || value === "opened") {
      adPending = true;
      if (adTimer === undefined) adTimer = setTimeout(fail, 120_000);
      publish();
      return;
    }
    if (value !== "closed" && value !== "failed") return;
    clearTimeout(adTimer); adTimer = undefined; adPending = false; publish();
    const resolve = adResolve; adResolve = undefined; resolve?.();
  };
  bridge.platform.on(bridge.EVENT_NAME.PAUSE_STATE_CHANGED, pauseChanged);
  bridge.platform.on(bridge.EVENT_NAME.AUDIO_STATE_CHANGED, audioChanged);
  bridge.advertisement.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, adChanged);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("focus", focus);
  window.addEventListener("pageshow", focus);
  if (["loading", "opened"].includes(bridge.advertisement.interstitialState)) { adPending = true; adTimer = setTimeout(fail, 120_000); }
  const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() { if (current() && !readyBridges.has(bridge)) bridge.setGameLoadingProgress(50); },
    gameReady() {
      if (!current() || !loaded || readyBridges.has(bridge)) return;
      readyBridges.add(bridge); bridge.setGameLoadingProgress(100); message("game_ready");
    },
    async loadData() {
      await verify(); assertCurrent();
      const values = await bridge.storage.get([saveKey, muteKey], false);
      assertCurrent();
      if (!Array.isArray(values) || values.length !== 2) throw new Error("playgama-save-invalid");
      const [data, storedMute] = values;
      if (data !== null && data !== undefined && typeof data !== "string") throw new Error("playgama-save-invalid");
      const value = data ?? "";
      if (new TextEncoder().encode(value).byteLength > MAX_SAVE_BYTES) throw new Error("playgama-save-too-large");
      muted = storedMute === null || storedMute === undefined || storedMute === "0" ? false : true;
      loaded = true; publish(); return value;
    },
    async saveData(data) {
      if (!loaded) throw new Error("playgama-save-before-load");
      if (new TextEncoder().encode(data).byteLength > MAX_SAVE_BYTES) throw new Error("playgama-save-too-large");
      await verify(); assertCurrent();
      await bridge.storage.set([saveKey], [data]);
      assertCurrent();
    },
    async getLanguage() { assertCurrent(); return bridge.platform.language || "en"; },
    isAudioEnabled: audioEnabled,
    onAudioEnabledChange(callback) { return subscribe(() => callback(audioEnabled())); },
    onPause(callback) {
      const changed = () => { if (paused()) callback(); };
      const unsubscribe = subscribe(changed);
      window.addEventListener("pagehide", callback); changed();
      return () => { unsubscribe(); window.removeEventListener("pagehide", callback); };
    },
    onResume(callback) { return subscribe(() => { if (!paused()) callback(); }); },
    logError() {},
    logWarning() {},
  };
  return {
    identity, sdk,
    canChangePreferences: () => loaded && !paused(),
    isMuted: () => !loaded || muted,
    onMutedChange(callback: (value: boolean) => void) { return subscribe(() => callback(!loaded || muted)); },
    setMuted(value: boolean): Promise<void> {
      assertCurrent();
      if (!loaded || paused()) return Promise.reject(new Error("playgama-preferences-unavailable"));
      muted = value; publish();
      const write = muteWrites.catch(() => {}).then(async () => {
        await verify(); assertCurrent();
        await bridge.storage.set([muteKey], [value ? "1" : "0"]);
        assertCurrent();
      });
      muteWrites = write;
      return write;
    },
    onGameplayStateChange(value: boolean) { desiredGameplay = value; updateGameplay(); },
    onCompletionCommitted(completion: LocalGameCompletion) {
      if (!current()) return;
      adEligible = completion.kind !== "skip";
      desiredGameplay = false; updateGameplay();
      if (completion.kind !== "skip") message(completion.kind === "win" ? "level_completed" : "level_failed", completion.mode);
      // flush() requests early sync; the SDK does not promise a remote commit receipt.
      void bridge.storage.flush().catch(() => {});
    },
    async onNaturalBreak() {
      assertCurrent();
      if (!adEligible || paused() || !bridge.advertisement.isInterstitialSupported) return;
      adEligible = false; adPending = true; publish();
      await new Promise<void>(resolve => {
        adResolve = resolve;
        // An unresponsive ad cannot resume gameplay behind a potentially visible overlay.
        adTimer = setTimeout(fail, 120_000);
        try { bridge.advertisement.showInterstitial(); }
        catch { adChanged("failed"); }
      });
      assertCurrent();
      if (paused()) await new Promise<void>(resolve => {
        const changed = () => { if (!active || !paused()) { unsubscribe(); resolve(); } };
        const unsubscribe = subscribe(changed); changed();
      });
      assertCurrent();
    },
    retire() {
      if (!active) return;
      active = false; desiredGameplay = false; publish();
      clearTimeout(adTimer); adResolve?.(); adResolve = undefined;
      bridge.platform.off(bridge.EVENT_NAME.PAUSE_STATE_CHANGED, pauseChanged);
      bridge.platform.off(bridge.EVENT_NAME.AUDIO_STATE_CHANGED, audioChanged);
      bridge.advertisement.off(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, adChanged);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("focus", focus);
      window.removeEventListener("pageshow", focus);
      listeners.clear();
    },
  };
}
export type PlaygamaSession = ReturnType<typeof createPlaygamaSession>;
