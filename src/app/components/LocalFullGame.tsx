import {useLayoutEffect, useMemo, useRef, type ComponentProps} from "react";
import {PlayHostApp} from "./PlayHostApp";
import {createHostedPlaySession} from "../session/HostedPlaySession";
import {createLocalHostServices, LOCAL_PLAYER_ID, type LocalCompletionCommitted, type LocalSaveStore} from "../services/localHostServices";
import {loadYouTubeContent, resolveYouTubeLocale, youtubeContentVersion} from "../../content/browser/bundledContent";
import "../styles/game.css";

/** The full game UI on browser-local services: no account, backend, multiplayer or purchases. */
export function LocalFullGame({store, multiplayerSignIn, naturalBreak, onCompletionCommitted, hostProps, externalInteractionBlocked = false}: {
  store: LocalSaveStore;
  externalInteractionBlocked?: boolean;
  multiplayerSignIn?: () => void;
  /** Host natural break (for example an interstitial) before the player's chosen next riddle. */
  naturalBreak?: () => Promise<void>;
  /** Host statistics/lifecycle hook, called after each finished round is saved. */
  onCompletionCommitted?: (completion: LocalCompletionCommitted) => void;
  /** Optional host lifecycle props (ready, gameplay activity, result breaks) passed straight to the full game. */
  hostProps?: Omit<ComponentProps<typeof PlayHostApp>, "session">;
}) {
  const completionHook = useRef(onCompletionCommitted);
  useLayoutEffect(() => { completionHook.current = onCompletionCommitted; });
  const session = useMemo(() => createHostedPlaySession({
    hostServices: createLocalHostServices({
      loadContent: loadYouTubeContent,
      contentVersion: youtubeContentVersion,
      resolveLocale: resolveYouTubeLocale,
      store,
      onCompletionCommitted: completion => completionHook.current?.(completion),
    }),
    platformCapabilities: {accountManagement: {username: true, avatar: false, deletion: true}, ...(multiplayerSignIn ? {multiplayerSignIn} : {}), ...(naturalBreak ? {naturalBreak} : {})},
    platformPlayerId: LOCAL_PLAYER_ID,
    initialPlayerData: null,
    hostConfigurationWarning: null,
    initialGameMode: "classic",
    initialRaceInbox: false,
    externalInteractionBlocked: false,
    raceAvailable: false,
    economyAvailable: true,
    raceLocalePolicy: "all",
  }), [store, multiplayerSignIn, naturalBreak]);
  const activeSession = useMemo(() => ({...session, externalInteractionBlocked}), [session, externalInteractionBlocked]);
  return <div className="player-save-layout"><div className="player-save-game"><PlayHostApp {...hostProps} session={activeSession} /></div></div>;
}
