import musicUrl from "./assets/cozy-puzzle.mp3?url&no-inline";
import actionUrl from "./assets/action.mp3?url&no-inline";
import winUrl from "./assets/win.mp3?url&no-inline";
import lossUrl from "./assets/loss.mp3?url&no-inline";

export type PlaygamaAudio = Readonly<{
  getSnapshot: () => boolean;
  subscribe: (listener: () => void) => () => void;
  setMuted: (value: boolean, notify?: boolean) => void;
  toggleMuted: () => void;
  setGameplayActive: (active: boolean) => void;
  setPlatformAudioEnabled: (enabled: boolean) => void;
  setPaused: (paused: boolean) => void;
  unlockFromGesture: () => void;
  playAction: () => void;
  playCompletion: (kind: "win" | "loss" | "skip") => void;
  dispose: () => void;
}>;

export type PlaygamaAudioOptions = Readonly<{
  initialMuted?: boolean;
  platformAudioEnabled?: boolean;
  initiallyPaused?: boolean;
  onMutedChange?: (muted: boolean) => void;
  gestureTarget?: HTMLElement;
}>;

/** Plays bundled, licensed recordings only; the host supplies Bridge lifecycle state. */
export function createPlaygamaAudio(options: PlaygamaAudioOptions = {}): PlaygamaAudio {
  const makeAudio = (url: string, volume: number): HTMLAudioElement => {
    const audio = new Audio(url);
    audio.preload = "none";
    audio.volume = volume;
    return audio;
  };
  const music = makeAudio(musicUrl, 0.16);
  music.loop = true;
  const effects = {
    action: makeAudio(actionUrl, 0.35),
    win: makeAudio(winUrl, 0.5),
    loss: makeAudio(lossUrl, 0.35),
  };
  const players = [music, ...Object.values(effects)];
  const primed = new Set<HTMLAudioElement>();
  const priming = new Set<HTMLAudioElement>();
  const pending = new Set<HTMLAudioElement>();
  const listeners = new Set<() => void>();
  const target = options.gestureTarget ?? document;
  let muted = options.initialMuted ?? true;
  let platformAudioEnabled = options.platformAudioEnabled ?? false;
  let paused = options.initiallyPaused ?? false;
  let gameplayActive = false;
  let disposed = false;
  let pageActive = true;
  let hasGesture = false;
  let playbackGeneration = 0;

  const mayPlay = (): boolean => !disposed && hasGesture && !muted && platformAudioEnabled && !paused
    && pageActive && document.visibilityState === "visible";
  const stopAll = (): void => {
    playbackGeneration += 1;
    players.forEach((audio) => audio.pause());
  };
  const tryPlay = (audio: HTMLAudioElement): void => {
    if (!mayPlay() || priming.has(audio) || pending.has(audio)) return;
    const generation = playbackGeneration;
    let succeeded = false;
    pending.add(audio);
    void audio.play().then(() => {
      succeeded = true;
      if (generation !== playbackGeneration || !mayPlay() || (audio === music && !gameplayActive)) audio.pause();
    }).catch(() => {
      // A later real gesture retries browser autoplay denial or an interrupted load.
      primed.delete(audio);
    }).finally(() => {
      pending.delete(audio);
      if (succeeded && generation !== playbackGeneration && audio === music && !disposed) syncPlayback();
    });
  };
  const syncPlayback = (): void => {
    if (!mayPlay()) {
      stopAll();
      return;
    }
    if (gameplayActive) {
      if (music.paused) tryPlay(music);
    } else {
      music.pause();
    }
  };
  const unlockFromGesture = (): void => {
    if (disposed) return;
    hasGesture = true;
    if (!mayPlay()) return;
    for (const audio of players) {
      if (primed.has(audio) || priming.has(audio) || pending.has(audio)) continue;
      // Prime the actual media elements inside the gesture for Safari's per-element policy.
      priming.add(audio);
      audio.muted = true;
      void audio.play().then(() => {
        primed.add(audio);
      }).catch(() => {
        primed.delete(audio);
      }).finally(() => {
        audio.pause();
        audio.muted = false;
        priming.delete(audio);
        if (!disposed && primed.has(audio)) syncPlayback();
      });
    }
    syncPlayback();
  };
  const playEffect = (audio: HTMLAudioElement): void => {
    if (!mayPlay() || priming.has(audio)) return;
    audio.currentTime = 0;
    tryPlay(audio);
  };
  const setMuted = (value: boolean, notify = true): void => {
    if (disposed || muted === value) return;
    muted = value;
    syncPlayback();
    listeners.forEach((listener) => listener());
    if (notify) options.onMutedChange?.(muted);
  };
  const onGesture = (event: Event): void => {
    if (!event.isTrusted || (event instanceof KeyboardEvent && (event.repeat || event.ctrlKey || event.metaKey || event.altKey))) return;
    unlockFromGesture();
  };
  const onClick = (event: Event): void => {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const button = event.target.closest("button");
    if (button && !button.disabled && !button.hasAttribute("data-playgama-audio-toggle")) playEffect(effects.action);
  };
  const onVisibility = (): void => syncPlayback();
  const onPageHide = (): void => {
    pageActive = false;
    stopAll();
  };
  const onPageShow = (): void => {
    pageActive = true;
    syncPlayback();
  };
  target.addEventListener("pointerdown", onGesture, {capture: true, passive: true});
  target.addEventListener("keydown", onGesture, {capture: true});
  target.addEventListener("click", onClick, {capture: true});
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", onPageShow);

  return {
    getSnapshot: () => muted,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setMuted,
    toggleMuted: () => setMuted(!muted),
    setGameplayActive(active) {
      gameplayActive = active;
      syncPlayback();
    },
    setPlatformAudioEnabled(enabled) {
      platformAudioEnabled = enabled;
      syncPlayback();
    },
    setPaused(value) {
      paused = value;
      syncPlayback();
    },
    unlockFromGesture,
    playAction: () => playEffect(effects.action),
    playCompletion: (kind) => playEffect(kind === "win" ? effects.win : kind === "loss" ? effects.loss : effects.action),
    dispose() {
      if (disposed) return;
      disposed = true;
      stopAll();
      listeners.clear();
      target.removeEventListener("pointerdown", onGesture, true);
      target.removeEventListener("keydown", onGesture, true);
      target.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      players.forEach((audio) => {
        audio.removeAttribute("src");
        audio.load();
      });
    },
  };
}
