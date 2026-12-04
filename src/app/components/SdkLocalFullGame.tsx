import {useEffect, useLayoutEffect, useMemo, useState, type ComponentProps} from "react";
import {LocalFullGame} from "./LocalFullGame";
import {installPlatformAudioOverride} from "../../gameplay/audio/platformAudio";
import type {YouTubeSdkPort} from "../../platform/contracts/localGamePolicy";

type HostProps = NonNullable<ComponentProps<typeof LocalFullGame>["hostProps"]>;

/**
 * The shared full game on a target's local SDK port: the port's save, first-frame
 * and ready signals, platform audio and pause. Optional hooks carry the target's
 * statistics, natural breaks and gameplay activity.
 */
export function SdkLocalFullGame({sdk, onCompletionCommitted, naturalBreak, onGameplayActivityChange, onBeforeResultDismiss}: {
  sdk: YouTubeSdkPort;
} & Pick<ComponentProps<typeof LocalFullGame>, "onCompletionCommitted" | "naturalBreak">
  & Pick<HostProps, "onGameplayActivityChange" | "onBeforeResultDismiss">) {
  const [interactionPaused, setInteractionPaused] = useState(false);
  const store = useMemo(() => ({load: () => sdk.loadData(), save: (value: string) => sdk.saveData(value)}), [sdk]);
  useEffect(() => { sdk.firstFrameReady(); }, [sdk]);
  useLayoutEffect(() => {
    let enabled = sdk.isAudioEnabled();
    let paused = false;
    const audio = installPlatformAudioOverride(enabled);
    const apply = () => { audio.setEnabled(enabled && !paused); setInteractionPaused(paused); };
    const stops = [
      sdk.onAudioEnabledChange(value => { enabled = value; apply(); }),
      sdk.onPause(() => { paused = true; apply(); }),
      sdk.onResume(() => { paused = false; apply(); }),
    ];
    apply();
    return () => { for (const stop of stops) stop(); audio.dispose(); };
  }, [sdk]);
  const hostProps = useMemo<HostProps>(() => ({
    onPlayable: () => sdk.gameReady(),
    onStartupUnavailable: () => sdk.gameReady(),
    ...(onGameplayActivityChange ? {onGameplayActivityChange} : {}),
    ...(onBeforeResultDismiss ? {onBeforeResultDismiss} : {}),
  }), [sdk, onGameplayActivityChange, onBeforeResultDismiss]);
  return <LocalFullGame store={store} externalInteractionBlocked={interactionPaused} onCompletionCommitted={onCompletionCommitted} naturalBreak={naturalBreak} hostProps={hostProps} />;
}
