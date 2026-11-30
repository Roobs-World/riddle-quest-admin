import {useMemo} from "react";
import {PlayHostApp} from "./PlayHostApp";
import {createHostedPlaySession} from "../session/HostedPlaySession";
import {createLocalHostServices, LOCAL_PLAYER_ID, type LocalSaveStore} from "../services/localHostServices";
import {loadYouTubeContent, resolveYouTubeLocale, youtubeContentVersion} from "../../content/browser/bundledContent";
import "../styles/game.css";

/** The full game UI on browser-local services: no account, backend, multiplayer or purchases. */
export function LocalFullGame({store, multiplayerSignIn}: {store: LocalSaveStore; multiplayerSignIn?: () => void}) {
  const session = useMemo(() => createHostedPlaySession({
    hostServices: createLocalHostServices({
      loadContent: loadYouTubeContent,
      contentVersion: youtubeContentVersion,
      resolveLocale: resolveYouTubeLocale,
      store,
    }),
    platformCapabilities: {accountManagement: {username: true, avatar: false, deletion: true}, ...(multiplayerSignIn ? {multiplayerSignIn} : {})},
    platformPlayerId: LOCAL_PLAYER_ID,
    initialPlayerData: null,
    hostConfigurationWarning: null,
    initialGameMode: "classic",
    initialRaceInbox: false,
    externalInteractionBlocked: false,
    raceAvailable: false,
    economyAvailable: true,
    raceLocalePolicy: "all",
  }), [store, multiplayerSignIn]);
  return <div className="player-save-layout"><div className="player-save-game"><PlayHostApp session={session} /></div></div>;
}
