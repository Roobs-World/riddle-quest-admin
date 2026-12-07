import {useMemo} from "react";
import type {AttemptRecoveryCapability, LifecycleCapability} from "../../platform/contracts/capabilities";
import {PlayHostApp} from "./PlayHostApp";
import {createHostedPlaySession} from "../session/HostedPlaySession";
import {createLocalHostServices, LOCAL_PLAYER_ID, type LocalSaveStore} from "../services/localHostServices";
import {loadYouTubeContent, resolveYouTubeLocale, youtubeContentVersion} from "../../content/browser/bundledContent";
import "../styles/game.css";

/** Outcome of a target's player-requested video; only `earned` funds the extra attempt. */
export type ExtraAttemptVideoOutcome = "earned" | "dismissed" | "unavailable";

/** The full game UI on browser-local services: no account, backend, multiplayer or purchases. */
export function LocalFullGame({store, multiplayerSignIn, lifecycle, externalInteractionBlocked = false, beforeResultContinue, extraAttemptVideo}: {
  store: LocalSaveStore; multiplayerSignIn?: () => void; lifecycle?: LifecycleCapability;
  externalInteractionBlocked?: boolean; beforeResultContinue?: () => Promise<void>;
  /** Target-owned opt-in video; supplied only where the target's ads are approved and consented. */
  extraAttemptVideo?: () => Promise<ExtraAttemptVideoOutcome>;
}) {
  const services = useMemo(() => createLocalHostServices({
    loadContent: loadYouTubeContent, contentVersion: youtubeContentVersion, resolveLocale: resolveYouTubeLocale, store,
  }), [store]);
  const attemptRecovery = useMemo((): AttemptRecoveryCapability | undefined => extraAttemptVideo ? {
    async request({riddleId, sessionToken}) {
      const outcome = await extraAttemptVideo();
      if (outcome === "dismissed") return {status: "cancelled"};
      if (outcome !== "earned") return {status: "unavailable", message: "Video unavailable."};
      return {status: "success", value: await services.grantExtraAttempt({riddleId, sessionToken})};
    },
  } : undefined, [extraAttemptVideo, services]);
  const session = useMemo(() => createHostedPlaySession({
    hostServices: services,
    platformCapabilities: {accountManagement: {username: true, avatar: false, deletion: true}, lifecycle,
      ...(multiplayerSignIn ? {multiplayerSignIn} : {}), ...(attemptRecovery ? {attemptRecovery} : {})},
    platformPlayerId: LOCAL_PLAYER_ID,
    initialPlayerData: null,
    hostConfigurationWarning: null,
    initialGameMode: "classic",
    initialRaceInbox: false,
    externalInteractionBlocked,
    raceAvailable: false,
    economyAvailable: true,
    raceLocalePolicy: "all",
  }), [services, multiplayerSignIn, lifecycle, externalInteractionBlocked, attemptRecovery]);
  return <div className="player-save-layout"><div className="player-save-game"><PlayHostApp session={session} beforeResultContinue={beforeResultContinue} /></div></div>;
}
