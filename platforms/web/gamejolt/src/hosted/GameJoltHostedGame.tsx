import {useCallback, useEffect, useState} from "react";
import {PlayHostApp} from "../../../../../src/app/components/PlayHostApp";
import {createHostedPlaySession} from "../../../../../src/app/session/HostedPlaySession";
import {createFirebaseHostServices} from "../../../../../src/platform/firebase/browserHostServices";
import type {HostServices} from "../../../../../src/platform/contracts/hostServices";
import type {PlayerData, PlatformCapabilities} from "../../../../../src/platform/contracts/capabilities";
import {PlayerProjectionPersistence} from "../../../../../src/accounts/browser/playerState/PlayerProjectionPersistence";
import {usePlayerProjectionRecovery} from "../../../../../src/accounts/hooks/usePlayerProjectionRecovery";
import {PlayerSaveRecoveryLayout} from "../../../../../src/accounts/components/recovery/PlayerSaveRecoveryLayout";
import {applyPlayerPreferences, clearBrowserPlayerState, installBrowserPlayerStateMutationGuard,
  subscribeToPlayerPreferenceChanges} from "../../../../../src/settings/browser/playerPreferences";
import {resolveYouTubeLocale} from "../../../../../src/content/catalog/bundledContent";
import type {YouTubeLocale} from "../../../../../src/platform/contracts/localGamePolicy";
import {youtubeText} from "../../../../../src/localization/copy/localGameCopy";
import {authenticateGameJolt} from "../authenticateGameJolt";
import {createGameJoltNativeClient, resumeGameJoltDeletion, startGameJoltSession, type GameJoltProof, type GameJoltNativeClient} from "../nativeClient";
import {createGameJoltHostedStorage} from "./GameJoltHostedStorage";
import {GameJoltMenu} from "../GameJoltMenu";
import {gameJoltCopy} from "../copy";
import {createGameJoltMatchmaking} from "./gameJoltMatchmaking";
import "../../../../../src/app/styles/game.css";

type Ready = {kind: "ready"; uid: string; username: string; services: HostServices; isCurrent: () => boolean;
  persistence: PlayerProjectionPersistence; initial: PlayerData | null; gate: ReturnType<typeof createGameJoltHostedStorage>["gate"];
  capabilities: PlatformCapabilities; races: ReturnType<typeof createGameJoltMatchmaking>;
  native: GameJoltNativeClient; session: ReturnType<typeof startGameJoltSession>; retire: () => void};
type State = {kind: "loading" | "error" | "recreate" | "deleted" | "deleting"} | Ready;

export function GameJoltHostedGame({proof, locale, onLocaleReady, onExit}: {
  proof: GameJoltProof; locale: YouTubeLocale; onLocaleReady: (locale: YouTubeLocale) => void; onExit: () => void;
}) {
  const [state, setState] = useState<State>({kind: "loading"});
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    let active = true;
    const lifetime = new AbortController();
    const isCurrent = () => active;
    let identity: Awaited<ReturnType<typeof authenticateGameJolt>> | undefined;
    let persistence: PlayerProjectionPersistence | undefined;
    let nativeSession: ReturnType<typeof startGameJoltSession> | undefined;
    let races: ReturnType<typeof createGameJoltMatchmaking> | undefined;
    let stopPreferences = () => {};
    let stopGuard = () => {};
    const retire = () => {
      if (!active) return;
      active = false; races?.retire(); stopPreferences(); stopGuard(); persistence?.detachRecovery();
      void persistence?.closeAndFlush().catch(() => {});
      void (nativeSession?.retire() ?? Promise.resolve()).finally(() => {lifetime.abort(); identity?.retire();});
    };
    void (async () => {
      try {
        identity = await authenticateGameJolt(proof, {signal: lifetime.signal, isCurrent,
          onInvalidated: () => {if (active) setState({kind: "error"}); retire();}});
        if (!active) {identity.retire(); return;}
        const native = createGameJoltNativeClient(proof, identity.uid, isCurrent);
        const {storage, gate} = createGameJoltHostedStorage(native, {...identity, isCurrent});
        const [preferences, initial] = await Promise.all([storage.readPreferences(), storage.readPlayerData()]);
        if (!active) return;
        clearBrowserPlayerState();
        const nextLocale = resolveYouTubeLocale(preferences.locale ?? navigator.language);
        applyPlayerPreferences({...preferences, locale: nextLocale}); onLocaleReady(nextLocale);
        stopGuard = installBrowserPlayerStateMutationGuard(() => active && gate.isOpen());
        persistence = new PlayerProjectionPersistence(storage, initial, preferences, gate);
        const currentPersistence = persistence;
        stopPreferences = subscribeToPlayerPreferenceChanges(change => {
          if (active && gate.isOpen()) void currentPersistence.updatePreferences(change).catch(() => {});
        });
        nativeSession = startGameJoltSession(native);
        const services = {...createFirebaseHostServices(), deleteAccount: async () => {await native("deleteAccount");}};
        races = createGameJoltMatchmaking({uid: identity.uid, isCurrent: () => active && gate.isOpen()});
        const capabilities: PlatformCapabilities = {accountManagement: {username: false, avatar: false, deletion: true}, matchmaking: races.matchmaking};
        setState({kind: "ready", uid: identity.uid, username: identity.username, services,
          isCurrent, persistence, initial, gate, native, session: nativeSession, capabilities, races, retire});
        void native("syncAwards").catch(() => {});
      } catch (error) {
        if (active) setState({kind: error instanceof Error && error.message === "deletion-in-progress" ? "deleting" :
          error instanceof Error && error.message === "rotated-token-and-recreation-required" ? "recreate" : "error"});
        retire();
      }
    })();
    return retire;
  }, [proof, onLocaleReady]);
  const recovery = usePlayerProjectionRecovery(state.kind === "ready" ? state.persistence : null, {
    canRecover: () => state.kind === "ready" && state.isCurrent() && state.gate.isOpen(),
  });
  const reportActivity = useCallback((value: boolean) => {setPlaying(value); if (state.kind === "ready") state.session.setPlaying(value);}, [state]);
  const copy = gameJoltCopy[locale];
  if (state.kind !== "ready") return <main className="yt-shell yt-center" aria-busy={state.kind === "loading"}>
    <p role={state.kind === "loading" ? "status" : "alert"}>{state.kind === "recreate" ? copy.recreateHelp :
      state.kind === "loading" ? youtubeText(locale, "loading") : state.kind === "deleted" ? copy.deleted : youtubeText(locale, "operationFailed")}</p>
    {state.kind !== "loading" && <button type="button" onClick={onExit}>{youtubeText(locale, "back")}</button>}
    {state.kind === "deleting" && <button type="button" onClick={() => {
      setState({kind: "loading"}); void resumeGameJoltDeletion(proof).then(() => setState({kind: "deleted"})).catch(() => setState({kind: "deleting"}));
    }}>{youtubeText(locale, "retry")}</button>}
  </main>;
  const syncAwards = async () => {if (state.isCurrent()) await state.native("syncAwards").catch(() => {});};
  return <div>
    <header className="gj-header"><strong>{state.username}</strong><button type="button" onClick={() => {state.retire(); onExit();}}>{copy.signOut}</button></header>
    <PlayerSaveRecoveryLayout recovery={recovery}>
      <PlayHostApp session={createHostedPlaySession({hostServices: state.services, platformCapabilities: state.capabilities,
        platformPlayerId: state.uid, registrationName: state.username, initialPlayerData: state.initial,
        accountDeletionServiceGate: state.gate, externalInteractionBlocked: false, raceAvailable: true, economyAvailable: true,
        onPlayerDataChange: update => {if (state.isCurrent()) void state.persistence.update(update).catch(() => {});}, raceLocalePolicy: "all"})}
        onGameplayActivityChange={reportActivity}
        onAuthoritativeComplete={syncAwards} onAuthoritativeRaceResult={syncAwards}
        onAccountDeletionRequested={async () => {
          state.gate.close(); state.races.retire(); await state.persistence.closeAndFlush().catch(() => {});
          await state.session.retire();
        }}
        onAccountDeleted={() => {clearBrowserPlayerState(); setState({kind: "deleted"}); state.retire();}} />
    </PlayerSaveRecoveryLayout>
    {!playing && <GameJoltMenu native={state.native} locale={locale} />}
  </div>;
}
