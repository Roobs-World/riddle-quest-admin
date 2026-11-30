import {useMemo} from "react";
import {PlayHostApp} from "../../../../src/app/components/PlayHostApp";
import {createHostedPlaySession} from "../../../../src/app/session/HostedPlaySession";
import {createLocalHostServices, LOCAL_PLAYER_ID} from "../../../../src/app/services/localHostServices";
import {loadYouTubeContent, resolveYouTubeLocale, youtubeContentVersion} from "../../../../src/content/browser/bundledContent";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import "../../../../src/app/styles/game.css";

/** The full game UI on browser-local services: no account, backend, multiplayer or purchases. */
export function WebLocalFullGame({sdk}: {sdk: YouTubeSdkPort}) {
  const session = useMemo(() => createHostedPlaySession({
    hostServices: createLocalHostServices({
      loadContent: loadYouTubeContent,
      contentVersion: youtubeContentVersion,
      resolveLocale: resolveYouTubeLocale,
      store: {load: () => sdk.loadData(), save: (value) => sdk.saveData(value)},
    }),
    platformCapabilities: {accountManagement: {username: true, avatar: false, deletion: true}},
    platformPlayerId: LOCAL_PLAYER_ID,
    initialPlayerData: null,
    hostConfigurationWarning: null,
    initialGameMode: "classic",
    initialRaceInbox: false,
    externalInteractionBlocked: false,
    raceAvailable: false,
    economyAvailable: true,
    raceLocalePolicy: "all",
  }), [sdk]);
  return <div className="player-save-layout"><div className="player-save-game"><PlayHostApp session={session} /></div></div>;
}
