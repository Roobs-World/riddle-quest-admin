import {useCallback, useEffect, useRef, useState} from "react";
import {PlayHostApp} from "../../../../../src/app/components/PlayHostApp";
import {createHostedPlaySession} from "../../../../../src/app/session/HostedPlaySession";
import {PlayerProjectionPersistence} from "../../../../../src/accounts/browser/playerState/PlayerProjectionPersistence";
import {usePlayerProjectionRecovery} from "../../../../../src/accounts/hooks/usePlayerProjectionRecovery";
import {PlayerSaveRecoveryLayout} from "../../../../../src/accounts/components/recovery/PlayerSaveRecoveryLayout";
import {installBrowserPlayerStateMutationGuard, subscribeToPlayerPreferenceChanges} from "../../../../../src/settings/browser/playerPreferences";
import {installPlatformAudioOverride} from "../../../../../src/gameplay/audio/platformAudio";
import {resolveYouTubeLocale} from "../../../../../src/content/catalog/bundledContent";
import type {YouTubeLocale} from "../../../../../src/platform/contracts/localGamePolicy";
import type {PlatformCapabilities, PlayerData} from "../../../../../src/platform/contracts/capabilities";
import {youtubeText} from "../../../../../src/localization/copy/localGameCopy";
import {createRequestId} from "../../../../../src/gameplay/session/requestIds";
import type {GamePixRuntime} from "../sdkTypes";
import type {GamePixSdkPort} from "../GamePixSdkPort";
import {gamePixCopy} from "../copy";
import {createGamePixClient, resumeGamePixDeletion, type GamePixClient} from "./GamePixClient";
import {createGamePixHostServices} from "./GamePixHostServices";
import {createGamePixHostedStorage} from "./storage";
import {restoreGamePixPreferences} from "./browserState";
import {createGamePixMatchmaking} from "./matchmaking";
import {GamePixNativeMenu} from "./NativeMenu";
import "../../../../../src/app/styles/game.css";

type Ready = {kind: "ready"; client: GamePixClient; services: ReturnType<typeof createGamePixHostServices>;
  persistence: PlayerProjectionPersistence; initial: PlayerData; capabilities: PlatformCapabilities;
  gate: ReturnType<typeof createGamePixHostedStorage>["gate"]; rooms: ReturnType<typeof createGamePixMatchmaking>;
  isCurrent(): boolean; retire(): void};
type State = {kind: "loading" | "error" | "deleting" | "recreate" | "deleted"} | Ready;

export function GamePixHostedGame({sdk, port, subject, locale, onLocaleReady, onExit, incoming, instant}: {
  sdk: GamePixRuntime; port: GamePixSdkPort; subject: string; locale: YouTubeLocale;
  onLocaleReady(locale: YouTubeLocale): void; onExit(): void; incoming: string | undefined; instant: boolean;
}) {
  const deletionAttempt = useRef(0);
  useEffect(() => () => {deletionAttempt.current++;}, [subject]);
  const [state, setState] = useState<State>({kind: "loading"});
  const [recreate, setRecreate] = useState(0);
  const [playable, setPlayable] = useState(false);
  const [paused, setPaused] = useState(!port.isAudioEnabled());
  const [playing, setPlaying] = useState(false);
  const [challengeId, setChallengeId] = useState(incoming);
  const [entryFailed, setEntryFailed] = useState(false);
  useEffect(() => {if (incoming) setChallengeId(incoming);}, [incoming]);
  useEffect(() => {
    let active = true;
    let client: GamePixClient | undefined;
    let persistence: PlayerProjectionPersistence | undefined;
    let rooms: ReturnType<typeof createGamePixMatchmaking> | undefined;
    let stopPreferences = () => {};
    let stopGuard = () => {};
    const isCurrent = () => active;
    const audio = installPlatformAudioOverride(port.isAudioEnabled());
    const stopAudio = port.onAudioEnabledChange(enabled => {audio.setEnabled(enabled); if (active) setPaused(!enabled);});
    const retire = () => {
      if (!active) return; active = false;
      stopPreferences(); stopGuard(); stopAudio(); audio.dispose();
      rooms?.retire(); persistence?.detachRecovery();
      void persistence?.closeAndFlush().catch(() => {}); client?.retire();
    };
    setState({kind: "loading"}); setPlayable(false);
    void (async () => {
      try {
        client = await createGamePixClient(sdk, {subject, isCurrent, onInvalidated() {if (active) setState({kind: "error"}); retire();}}, recreate > 0);
        if (!active) {client.retire(); return;}
        const {storage, gate} = createGamePixHostedStorage(client, {...client, isCurrent});
        const services = createGamePixHostServices(client);
        const [preferences, draft, profile] = await Promise.all([storage.readPreferences(), storage.readPlayerData(), services.loadProfile(client.uid)]);
        if (!active) return;
        const nextLocale = resolveYouTubeLocale(preferences.locale ?? sdk.lang());
        restoreGamePixPreferences({...preferences, locale: nextLocale}); onLocaleReady(nextLocale);
        const initial: PlayerData = {schemaVersion: 1, updatedAt: Date.now(), ...draft, ...(profile ? {profile} : {})};
        stopGuard = installBrowserPlayerStateMutationGuard(() => active && gate.isOpen());
        persistence = new PlayerProjectionPersistence(storage, initial, preferences, gate);
        const owner = persistence;
        stopPreferences = subscribeToPlayerPreferenceChanges(change => {
          if (active && gate.isOpen()) void owner.updatePreferences(change).catch(() => {});
        });
        rooms = createGamePixMatchmaking(client, sdk, () => !port.isAudioEnabled());
        const capabilities: PlatformCapabilities = {accountManagement: {username: true, avatar: false, deletion: true},
          lifecycle: {onPause: port.onPause, onResume: port.onResume}, matchmaking: rooms.matchmaking};
        setState({kind: "ready", client, persistence, initial, services, gate, capabilities, rooms, isCurrent, retire});
      } catch (error) {
        if (active) setState({kind: error instanceof Error && ["gamepix-deletion-pending", "gamepix-deletion-incomplete"].includes(error.message)
          ? "deleting" : error instanceof Error && ["gamepix-recreation-required", "fresh-identity-required"].includes(error.message) ? "recreate" : "error"});
        retire();
      }
    })();
    return retire;
  }, [sdk, port, subject, recreate, onLocaleReady]);
  const recovery = usePlayerProjectionRecovery(state.kind === "ready" ? state.persistence : null,
    {canRecover: () => state.kind === "ready" && state.isCurrent() && state.gate.isOpen(),
      lifecycle: state.kind === "ready" ? state.capabilities.lifecycle : undefined});
  const onPlayable = useCallback(() => {
    if (state.kind !== "ready") return;
    void port.hostedReady().then(() => {if (state.isCurrent()) setPlayable(true);}).catch(() => setEntryFailed(true));
  }, [port, state]);
  useEffect(() => {
    if (state.kind !== "ready" || !playable || !instant || incoming || challengeId) return;
    let started = false;
    let cancelled = false;
    const requestId = createRequestId("gamepix-instant");
    const enter = () => {
      if (cancelled || started || !state.isCurrent() || !port.isAudioEnabled()) return;
      started = true;
      void state.rooms.createPrivate(locale, requestId).then(view => {
        if (cancelled) {void state.rooms.live.retireJoin?.({requestId}).catch(() => {}); return;}
        if (state.isCurrent() && view.challengeId) setChallengeId(view.challengeId);
      }).catch(() => {if (state.isCurrent()) setEntryFailed(true);});
    };
    const stop = port.onResume(enter);
    enter();
    return () => {cancelled = true; stop();};
  }, [state, playable, instant, incoming, challengeId, locale, port]);
  const reportActivity = useCallback((active: boolean) => {setPlaying(active); port.onGameplayActivityChange(active);}, [port]);
  const copy = gamePixCopy[locale];
  if (state.kind !== "ready") return <main className="yt-shell yt-center" aria-busy={state.kind === "loading"}>
    <p role={state.kind === "loading" ? "status" : "alert"}>{state.kind === "loading" ? youtubeText(locale, "loading") :
      state.kind === "deleted" ? copy.deleted : youtubeText(locale, "operationFailed")}</p>
    {state.kind === "deleting" && <button type="button" onClick={() => {
      const attempt = ++deletionAttempt.current;
      const isCurrent = () => deletionAttempt.current === attempt;
      setState({kind: "loading"});
      void resumeGamePixDeletion(sdk, {subject, isCurrent}).then(() => {if (isCurrent()) setState({kind: "deleted"});})
        .catch(() => {if (isCurrent()) setState({kind: "deleting"});});
    }}>{youtubeText(locale, "retry")}</button>}
    {state.kind === "recreate" && <button type="button" onClick={() => setRecreate(value => value + 1)}>{copy.recreate}</button>}
    {state.kind !== "loading" && <button type="button" onClick={onExit}>{copy.solo}</button>}
  </main>;
  return <div className="gpx-hosted">
    <div inert={paused} aria-busy={paused}>
      <PlayerSaveRecoveryLayout recovery={recovery}>
        <PlayHostApp session={createHostedPlaySession({hostServices: state.services, platformCapabilities: state.capabilities,
          platformPlayerId: state.client.uid, registrationName: state.initial.profile?.username, initialPlayerData: state.initial,
          accountDeletionServiceGate: state.gate, externalInteractionBlocked: paused, raceAvailable: true, economyAvailable: true,
          raceLocalePolicy: "all", initialRaceChallengeId: challengeId, initialRaceLobby: instant,
          onPlayerDataChange: update => {if (state.isCurrent()) void state.persistence.update(update).catch(() => {});}})}
          onPlayable={onPlayable} onStartupUnavailable={onPlayable} onGameplayActivityChange={reportActivity}
          onAuthoritativeComplete={(_, result) => {if (state.isCurrent()) {
            try {if (result.isCorrect) sdk.happyMoment("level_complete"); else sdk.sadMoment("level_failed");} catch { /* Native feedback cannot change an authoritative result. */ }
          }}}
          onResultScreen={() => port.beforeResultDismiss()}
          onAccountDeletionRequested={async () => {state.gate.close(); state.rooms.retire(); await state.persistence.closeAndFlush().catch(() => {});}}
          onAccountDeleted={() => {state.retire(); setState({kind: "deleted"});}} />
      </PlayerSaveRecoveryLayout>
      {!playing && <GamePixNativeMenu sdk={sdk} rooms={state.rooms} locale={locale} disabled={paused} />}
      {!playing && <button type="button" disabled={paused} onClick={() => {
        void state.persistence.closeAndFlush().then(() => {state.retire(); onExit();}).catch(() => setEntryFailed(true));
      }}>{copy.solo}</button>}
    </div>
    {entryFailed && <p role="alert">{youtubeText(locale, "operationFailed")}</p>}
  </div>;
}
