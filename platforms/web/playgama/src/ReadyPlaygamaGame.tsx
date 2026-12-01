import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {LocalFullGame} from "../../../../src/app/components/LocalFullGame";
import type {LocalCompletionCommitted} from "../../../../src/app/services/localHostServices";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createPlaygamaAudio, type PlaygamaAudio} from "./audio/PlaygamaAudio";
import {PlaygamaAudioToggle} from "./audio/PlaygamaAudioToggle";
import {playgamaCopy} from "./PlaygamaCopy";
import type {PlaygamaSession} from "./PlaygamaSdkPort";
import type {PlaygamaBridge} from "./playgamaSdk";

/** The shared full game on Playgama's player-scoped Bridge storage, lifecycle and audio. */
export function ReadyPlaygamaGame({session, bridge, locale, onLocaleReady, onLogin}: {
  session: PlaygamaSession;
  bridge: PlaygamaBridge;
  locale: YouTubeLocale;
  onLocaleReady: (locale: YouTubeLocale) => void;
  onLogin: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [audio, setAudio] = useState<PlaygamaAudio | null>(null);
  const [muteSave, setMuteSave] = useState<"saved" | "saving" | "failed">("saved");
  const [controlsEnabled, setControlsEnabled] = useState(false);
  const mounted = useRef(false);
  const muteAttempt = useRef(0);
  const persistMuted = useCallback((value: boolean) => {
    const attempt = ++muteAttempt.current;
    setMuteSave("saving");
    void Promise.resolve().then(() => session.setMuted(value)).then(() => {
      if (mounted.current && attempt === muteAttempt.current) setMuteSave("saved");
    }).catch(() => {
      if (mounted.current && attempt === muteAttempt.current) setMuteSave("failed");
    });
  }, [session]);
  useEffect(() => {
    mounted.current = true;
    const controller = createPlaygamaAudio({
      initialMuted: session.isMuted(),
      platformAudioEnabled: session.sdk.isAudioEnabled(),
      initiallyPaused: bridge.platform.isPaused,
      gestureTarget: root.current ?? undefined,
      onMutedChange: persistMuted,
    });
    const unsubscribe = [
      session.onMutedChange(value => {
        controller.setMuted(value, false);
        setControlsEnabled(session.canChangePreferences());
      }),
      session.sdk.onAudioEnabledChange(value => controller.setPlatformAudioEnabled(value)),
      session.sdk.onPause(() => controller.setPaused(true)),
      session.sdk.onResume(() => controller.setPaused(false)),
    ];
    setAudio(controller);
    session.sdk.firstFrameReady();
    return () => {
      mounted.current = false;
      muteAttempt.current++;
      unsubscribe.forEach(remove => remove());
      session.onGameplayStateChange(false);
      controller.dispose();
    };
  }, [session, bridge, persistMuted]);
  useEffect(() => { onLocaleReady(locale); }, [locale, onLocaleReady]);
  /** The first successful load reports readiness to Bridge and starts the gameplay lifecycle. */
  const store = useMemo(() => ({
    async load() {
      const value = await session.sdk.loadData();
      session.sdk.gameReady();
      session.onGameplayStateChange(true);
      return value;
    },
    save: (value: string) => session.sdk.saveData(value),
  }), [session]);
  const completed = useCallback((completion: LocalCompletionCommitted) => {
    session.onCompletionCommitted(completion);
    // The full game moves straight on to its result and next round, so Bridge keeps reporting active play.
    session.onGameplayStateChange(true);
    audio?.playCompletion(completion.kind);
  }, [session, audio]);
  const canLogin = session.identity.guest && bridge.player.isAuthorizationSupported;
  return <div ref={root} className="playgama-session">
    {audio && <div className="playgama-audio-toolbar">
      {canLogin && <button type="button" className="playgama-login" disabled={muteSave !== "saved"} onClick={onLogin}>{playgamaCopy(locale).login}</button>}
      <PlaygamaAudioToggle audio={audio} locale={locale} disabled={!controlsEnabled || muteSave === "saving"} />
    </div>}
    {muteSave === "failed" && audio && <div className="playgama-notice" role="alert">
      <p>{youtubeText(locale, "saveFailed")}</p>
      <button type="button" disabled={!controlsEnabled} onClick={() => persistMuted(audio.getSnapshot())}>{youtubeText(locale, "retry")}</button>
    </div>}
    {audio && <div className="playgama-full"><LocalFullGame store={store} naturalBreak={session.onNaturalBreak} onCompletionCommitted={completed} /></div>}
  </div>;
}
