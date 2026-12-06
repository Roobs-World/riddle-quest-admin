import {useMemo} from "react";
import {PlayHostApp} from "./PlayHostApp";
import {createHostedPlaySession} from "../session/HostedPlaySession";
import {createLocalHostServices, LOCAL_PLAYER_ID, type LocalSaveStore} from "../services/localHostServices";
import {loadYouTubeContent, resolveYouTubeLocale, youtubeContentVersion} from "../../content/browser/bundledContent";
import "../styles/game.css";
import type {LifecycleCapability} from "../../platform/contracts/capabilities";

/** The full game UI on browser-local services: no account, backend, multiplayer or purchases. */
export function LocalFullGame({store, multiplayerSignIn, lifecycle, externalInteractionBlocked = false, beforeResultContinue}: {
  store: LocalSaveStore; multiplayerSignIn?: () => void; lifecycle?: LifecycleCapability;
  externalInteractionBlocked?: boolean; beforeResultContinue?: () => Promise<void>;
}) {
  const services = useMemo(() => createLocalHostServices({
    loadContent: loadYouTubeContent, contentVersion: youtubeContentVersion, resolveLocale: resolveYouTubeLocale, store,
  }), [store]);
  const session = useMemo(() => createHostedPlaySession({
    hostServices: services,
    platformCapabilities: {accountManagement: {username: true, avatar: false, deletion: true}, lifecycle, ...(multiplayerSignIn ? {multiplayerSignIn} : {})},
    platformPlayerId: LOCAL_PLAYER_ID,
    initialPlayerData: null,
    hostConfigurationWarning: null,
    initialGameMode: "classic",
    initialRaceInbox: false,
    externalInteractionBlocked,
    raceAvailable: false,
    economyAvailable: true,
    raceLocalePolicy: "all",
  }), [services, multiplayerSignIn, lifecycle, externalInteractionBlocked]);
  return <div className="player-save-layout"><div className="player-save-game"><PlayHostApp session={session} beforeResultContinue={beforeResultContinue} /></div></div>;
}
