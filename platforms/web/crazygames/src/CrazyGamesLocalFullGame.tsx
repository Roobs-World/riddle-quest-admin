import {useCallback, useEffect, useMemo, useState, useSyncExternalStore} from "react";
import {LocalFullGame} from "../../../../src/app/components/LocalFullGame";
import type {LocalCompletionCommitted} from "../../../../src/app/services/localHostServices";
import {installPlatformAudioOverride} from "../../../../src/gameplay/audio/platformAudio";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import type {CrazyGamesSession} from "./CrazyGamesSdkPort";
import {CrazyGamesMenu} from "./CrazyGamesMenu";

/**
 * The shared full game on CrazyGames Data Module saves.
 * CrazyGames owns loading/gameplay signals, platform audio and the midgame break at the result boundary.
 */
export function CrazyGamesLocalFullGame({session, locale}: {session: CrazyGamesSession; locale: YouTubeLocale}) {
  const native = useSyncExternalStore(session.subscribe, session.getState);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const audio = installPlatformAudioOverride(session.sdk.isAudioEnabled());
    const stopAudio = session.sdk.onAudioEnabledChange(audio.setEnabled);
    return () => { stopAudio(); audio.setEnabled(false); };
  }, [session]);
  const store = useMemo(() => ({load: () => session.sdk.loadData(), save: (value: string) => session.sdk.saveData(value)}), [session]);
  const reportActivity = useCallback((value: boolean) => { setPlaying(value); session.onGameplayActivityChange(value); }, [session]);
  const completed = useCallback((completion: LocalCompletionCommitted) => {
    // Queues the midgame break that the result's Next/Continue boundary awaits.
    session.onCompletionCommitted({kind: completion.kind, totalWins: completion.totalWins, newlyUnlockedAchievementIds: []});
  }, [session]);
  const hostProps = useMemo(() => ({
    onPlayable: session.sdk.gameReady,
    onStartupUnavailable: session.sdk.gameReady,
    onGameplayActivityChange: reportActivity,
    onBeforeResultDismiss: session.onBeforeResultDismiss,
  }), [session, reportActivity]);
  return <div className="crazygames-online-shell">
    <LocalFullGame store={store} onCompletionCommitted={completed} hostProps={hostProps} />
    {!playing && <CrazyGamesMenu session={session} locale={locale} disabled={native.paused} showBanner={native.bannerAvailable} />}
  </div>;
}
