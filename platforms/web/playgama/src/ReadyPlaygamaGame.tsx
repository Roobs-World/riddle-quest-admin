import {useCallback, useEffect, useRef, useState} from "react";
import {YouTubePlayableApp, type LocalGameCompletion} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createPlaygamaAudio, type PlaygamaAudio} from "./audio/PlaygamaAudio";
import {PlaygamaAudioToggle} from "./audio/PlaygamaAudioToggle";
import {playgamaCopy} from "./PlaygamaCopy";
import type {PlaygamaSession} from "./PlaygamaSdkPort";
import type {PlaygamaBridge} from "./playgamaSdk";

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
    return () => {
      mounted.current = false;
      muteAttempt.current++;
      unsubscribe.forEach(remove => remove());
      controller.dispose();
    };
  }, [session, bridge, persistMuted]);
  const gameplayChanged = useCallback((active: boolean) => {
    session.onGameplayStateChange(active);
    audio?.setGameplayActive(active);
  }, [session, audio]);
  const completed = useCallback((completion: LocalGameCompletion) => {
    session.onCompletionCommitted(completion);
    audio?.playCompletion(completion.kind);
  }, [session, audio]);
  return <div ref={root} className="playgama-session">
    {audio && <div className="playgama-audio-toolbar">
      <PlaygamaAudioToggle audio={audio} locale={locale} disabled={!controlsEnabled || muteSave === "saving"} />
    </div>}
    {muteSave === "failed" && audio && <div className="playgama-notice" role="alert">
      <p>{youtubeText(locale, "saveFailed")}</p>
      <button type="button" disabled={!controlsEnabled} onClick={() => persistMuted(audio.getSnapshot())}>{youtubeText(locale, "retry")}</button>
    </div>}
    {audio && <YouTubePlayableApp sdk={session.sdk} onLocaleReady={onLocaleReady}
      inputDevice={bridge.device.type === "mobile" || bridge.device.type === "tablet" ? "touch" : "desktop"}
      enableInteractiveGuidance={true} onGameplayStateChange={gameplayChanged}
      onCompletionCommitted={completed} onNaturalBreak={session.onNaturalBreak}
      renderSettings={session.identity.guest && bridge.player.isAuthorizationSupported ? ({locale: settingsLocale, disabled}) =>
        <button type="button" disabled={disabled || muteSave !== "saved"} onClick={onLogin}>{playgamaCopy(settingsLocale).login}</button> : undefined} />}
  </div>;
}
