import {installPlatformAudioOverride} from "../../../../src/gameplay/audio/platformAudio";
import type {LifecycleCapability} from "../../../../src/platform/contracts/capabilities";
import type {YandexSdk} from "./yandexSdk";

type Snapshot = Readonly<{paused: boolean; retired: boolean}>;

export class YandexRuntime {
  readonly sdk: YandexSdk;
  private readonly abort = new AbortController();
  private readonly reasons = new Set<string>(["startup"]);
  private readonly listeners = new Set<() => void>();
  private readonly retireListeners = new Set<() => void>();
  private readonly pauseListeners = new Set<() => void | Promise<void>>();
  private readonly resumeListeners = new Set<() => void | Promise<void>>();
  private readonly audio = installPlatformAudioOverride(false);
  private snapshot: Snapshot = {paused: true, retired: false};
  private requestedGameplay = false;
  private reportedGameplay = false;
  private readyReported = false;
  private interfaceReady = false;
  private disposed = false;
  readonly signal = this.abort.signal;

  constructor(sdk: YandexSdk) {
    this.sdk = sdk;
    try {
      sdk.on("game_api_pause", this.pause);
      sdk.on("game_api_resume", this.resume);
      sdk.on(sdk.EVENTS.ACCOUNT_SELECTION_DIALOG_OPENED, this.accountChanged);
      sdk.on(sdk.EVENTS.ACCOUNT_SELECTION_DIALOG_CLOSED, this.accountChanged);
      document.addEventListener("visibilitychange", this.visibility);
      window.addEventListener("pagehide", this.accountChanged);
      this.visibility();
    } catch {this.dispose(); throw new Error("yandex-lifecycle-subscription-failed");}
  }

  private pause = () => this.setPause("platform", true);
  private resume = () => this.setPause("platform", false);
  private visibility = () => this.setPause("document", document.visibilityState !== "visible");
  private accountChanged = () => this.retire();
  getSnapshot = (): Snapshot => this.snapshot;
  subscribe = (listener: () => void) => {this.listeners.add(listener); return () => {this.listeners.delete(listener);};};
  onRetire(listener: () => void): () => void {
    if (this.snapshot.retired) {listener(); return () => undefined;}
    this.retireListeners.add(listener);
    return () => {this.retireListeners.delete(listener);};
  }
  assertCurrent(): void {
    if (this.signal.aborted || this.disposed) throw new Error("yandex-owner-retired");
  }
  assertInteractive(): void {
    this.assertCurrent();
    if (this.snapshot.paused) throw new Error("yandex-game-paused");
  }
  admit(): void {this.assertCurrent(); this.setPause("startup", false);}
  setPause(reason: "platform" | "document" | "startup" | "authorization", paused: boolean): void {
    if (paused) this.reasons.add(reason); else this.reasons.delete(reason);
    this.publish();
  }
  private publish(): void {
    const paused = this.signal.aborted || this.reasons.size > 0;
    const previous = this.snapshot;
    this.snapshot = {paused, retired: this.signal.aborted};
    try {this.audio.setEnabled(!paused);} catch {this.retire(); return;}
    this.reportReady();
    this.syncGameplay();
    if (previous.paused !== paused) {
      for (const listener of paused ? this.pauseListeners : this.resumeListeners) this.notifyLifecycle(listener);
    }
    if (previous.paused !== paused || previous.retired !== this.snapshot.retired) {
      for (const listener of this.listeners) {try {listener();} catch { /* One view must not prevent ownership revocation. */ }}
    }
  }
  private notifyLifecycle(listener: () => void | Promise<void>): void {
    try {void Promise.resolve(listener()).catch(() => undefined);} catch { /* A listener cannot reopen platform admission. */ }
  }
  readonly lifecycle: LifecycleCapability = {
    onPause: listener => {
      this.pauseListeners.add(listener);
      if (this.snapshot.paused) this.notifyLifecycle(listener);
      return () => {this.pauseListeners.delete(listener);};
    },
    onResume: listener => {this.resumeListeners.add(listener); return () => {this.resumeListeners.delete(listener);};},
  };
  gameReady = (): void => {
    if (this.signal.aborted || this.disposed) return;
    this.interfaceReady = true;
    this.reportReady();
    this.syncGameplay();
  };
  private reportReady(): void {
    if (!this.interfaceReady || this.readyReported || this.snapshot.paused || this.disposed) return;
    try {this.sdk.features.LoadingAPI.ready(); this.readyReported = true;} catch {this.retire();}
  }
  setGameplay = (playing: boolean): void => {this.requestedGameplay = playing; this.syncGameplay();};
  private syncGameplay(): void {
    const playing = this.readyReported && this.requestedGameplay && !this.snapshot.paused && !this.disposed;
    if (playing === this.reportedGameplay) return;
    this.reportedGameplay = playing;
    try {if (playing) this.sdk.features.GameplayAPI.start(); else this.sdk.features.GameplayAPI.stop();}
    catch {this.retire();}
  }
  retire(): void {
    if (this.signal.aborted) return;
    this.abort.abort();
    try {this.publish();} finally {
      for (const listener of this.retireListeners) {try {listener();} catch { /* Continue revoking every owner. */ }}
      this.retireListeners.clear();
    }
  }
  /** Capture guards close input immediately, before React renders the paused snapshot. */
  bindInputRoot(root: HTMLElement): () => void {
    const block = (event: Event) => {
      if (!this.snapshot.paused) return;
      event.preventDefault(); event.stopImmediatePropagation();
    };
    const apply = () => {root.inert = this.snapshot.paused;};
    const events = ["pointerdown", "pointerup", "click", "keydown", "keyup", "input", "submit"];
    for (const name of events) root.addEventListener(name, block, true);
    const stop = this.subscribe(apply); apply();
    return () => {stop(); for (const name of events) root.removeEventListener(name, block, true); root.inert = false;};
  }
  dispose(): void {
    if (this.disposed) return;
    this.retire(); this.disposed = true;
    for (const [event, listener] of [
      ["game_api_pause", this.pause], ["game_api_resume", this.resume],
      [this.sdk.EVENTS.ACCOUNT_SELECTION_DIALOG_OPENED, this.accountChanged],
      [this.sdk.EVENTS.ACCOUNT_SELECTION_DIALOG_CLOSED, this.accountChanged],
    ] as const) {
      try {this.sdk.off(event, listener);} catch { /* Finish all local cleanup even if the SDK is unavailable. */ }
    }
    document.removeEventListener("visibilitychange", this.visibility);
    window.removeEventListener("pagehide", this.accountChanged);
    try {this.audio.dispose();} finally {this.listeners.clear(); this.pauseListeners.clear(); this.resumeListeners.clear();}
  }
}
