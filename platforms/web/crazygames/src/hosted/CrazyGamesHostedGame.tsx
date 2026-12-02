import {useCallback, useEffect, useState, useSyncExternalStore} from "react";
import {PlayHostApp} from "../../../../../src/app/components/PlayHostApp";
import {createHostedPlaySession} from "../../../../../src/app/session/HostedPlaySession";
import {createFirebaseHostServices} from "../../../../../src/platform/firebase/browserHostServices";
import {firebaseFunctions} from "../../../../../src/platform/firebase/browserClient";
import {encryptedHttpsCallable} from "../../../../../src/platform/firebase/encryptedCallable";
import type {HostServices, ProductSummary} from "../../../../../src/platform/contracts/hostServices";
import type {PlatformCapabilities, PlayerData, PlayerDataUpdate} from "../../../../../src/platform/contracts/capabilities";
import {PlayerProjectionPersistence} from "../../../../../src/accounts/browser/playerState/PlayerProjectionPersistence";
import {usePlayerProjectionRecovery} from "../../../../../src/accounts/hooks/usePlayerProjectionRecovery";
import {PlayerSaveRecoveryLayout} from "../../../../../src/accounts/components/recovery/PlayerSaveRecoveryLayout";
import {applyPlayerPreferences, clearBrowserPlayerState, installBrowserPlayerStateMutationGuard,
  subscribeToPlayerPreferenceChanges} from "../../../../../src/settings/browser/playerPreferences";
import {installPlatformAudioOverride} from "../../../../../src/gameplay/audio/platformAudio";
import {resolveYouTubeLocale} from "../../../../../src/content/catalog/bundledContent";
import type {YouTubeLocale} from "../../../../../src/platform/contracts/localGamePolicy";
import {youtubeText} from "../../../../../src/localization/copy/localGameCopy";
import {authenticateCrazyGames} from "../authenticateCrazyGames";
import {crazyGamesBackendConfiguration} from "../crazyGamesBackendConfiguration";
import {CrazyGamesMenu} from "../CrazyGamesMenu";
import {createCrazyGamesCommerce} from "../commerce/CrazyGamesCommerce";
import type {CrazyGamesApi, CrazyGamesUser} from "../crazyGamesSdk";
import type {CrazyGamesSession} from "../CrazyGamesSdkPort";
import {createCrazyGamesHostedStorage} from "./CrazyGamesHostedStorage";
import {createCrazyGamesRooms} from "./crazyGamesRooms";
import {createCrazyGamesRewardedContinue} from "./CrazyGamesRewardedContinue";
import {crazyGamesHostedCopy} from "./crazyGamesHostedCopy";
import {createCrazyGamesPresence} from "./crazyGamesPresence";
import "../../../../../src/app/styles/game.css";

type Ready = {
  kind: "ready"; uid: string; isCurrent: () => boolean; services: HostServices; capabilities: PlatformCapabilities;
  persistence: PlayerProjectionPersistence; initialPlayerData: PlayerData | null;
  gate: ReturnType<typeof createCrazyGamesHostedStorage>["gate"];
  commerce: ReturnType<typeof createCrazyGamesCommerce>;
  retire: () => void;
  retireRooms: () => void;
  presence?: ReturnType<typeof createCrazyGamesPresence>;
};
type State = {kind: "loading" | "error" | "unconfigured" | "deleted"} | Ready;
type Props = {api: CrazyGamesApi; session: CrazyGamesSession; user: CrazyGamesUser; locale: YouTubeLocale;
  onLocaleReady: (locale: YouTubeLocale) => void};

export function CrazyGamesHostedGame({api, session, user, locale, onLocaleReady}: Props) {
  const [state, setState] = useState<State>({kind: "loading"});
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [challengeId, setChallengeId] = useState<string>();
  const [shareLink, setShareLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [presenceState, setPresenceState] = useState({enabled: false, busy: false, failed: false});
  const native = useSyncExternalStore(session.subscribe, session.getState);
  useEffect(() => {
    let active = true;
    const lifetime = new AbortController();
    const isCurrent = () => active && session.isCurrent();
    let identity: Awaited<ReturnType<typeof authenticateCrazyGames>> | undefined;
    let persistence: PlayerProjectionPersistence | undefined;
    let rooms: ReturnType<typeof createCrazyGamesRooms> | undefined;
    let commerce: ReturnType<typeof createCrazyGamesCommerce> | undefined;
    let presence: ReturnType<typeof createCrazyGamesPresence> | undefined;
    let stopCommerceResume = () => {};
    let stopPreferences = () => {};
    let stopBrowserGuard = () => {};
    const audio = installPlatformAudioOverride(session.sdk.isAudioEnabled());
    const stopAudio = session.sdk.onAudioEnabledChange(audio.setEnabled);
    const retire = () => {
      if (!active) return;
      active = false;
      lifetime.abort();
      rooms?.retire(); commerce?.retire(); identity?.retire();
      void presence?.retire().catch(() => {});
      stopPreferences(); stopBrowserGuard(); stopCommerceResume(); stopAudio(); audio.setEnabled(false);
      persistence?.detachRecovery();
      void persistence?.closeAndFlush().catch(() => {});
    };
    const stopNative = session.subscribe(() => { if (!session.isCurrent()) retire(); });
    if (!crazyGamesBackendConfiguration() || api.game.isOfflineMode) {
      session.sdk.gameReady(); setState({kind: "unconfigured"});
    } else void (async () => {
      try {
        identity = await authenticateCrazyGames(api, {signal: lifetime.signal, isCurrent,
          onInvalidated: () => { if (session.isCurrent()) setState({kind: "error"}); retire(); }});
        if (!isCurrent()) { identity.retire(); return; }
        const {uid, accountGeneration} = identity;
        const {storage, gate} = createCrazyGamesHostedStorage(api, {uid, accountGeneration, isCurrent});
        const [preferences, initialPlayerData] = await Promise.all([storage.readPreferences(), storage.readPlayerData()]);
        if (!isCurrent()) return;
        clearBrowserPlayerState();
        const initialLocale = resolveYouTubeLocale(preferences.locale ?? api.user.systemInfo.locale ?? navigator.language);
        applyPlayerPreferences({...preferences, locale: initialLocale}); onLocaleReady(initialLocale);
        stopBrowserGuard = installBrowserPlayerStateMutationGuard(() => isCurrent() && gate.isOpen());
        persistence = new PlayerProjectionPersistence(storage, initialPlayerData, preferences, gate);
        const currentPersistence = persistence;
        stopPreferences = subscribeToPlayerPreferenceChanges(change => {
          if (isCurrent() && gate.isOpen()) void currentPersistence.updatePreferences(change).catch(() => {});
        });
        const services = createFirebaseHostServices();
        rooms = createCrazyGamesRooms(api, {uid, isCurrent: () => isCurrent() && gate.isOpen(),
          onInvitation: next => { if (isCurrent()) setChallengeId(next); },
          onShareLink: next => { if (isCurrent()) { setShareLink(next); setCopied(false); } }});
        commerce = createCrazyGamesCommerce({sdk: api, uid, accountGeneration, isCurrent: () => isCurrent() && gate.isOpen(),
          runDialog: session.runDialog,
          refreshProfile: () => services.loadProfile(uid),
          onProducts: next => { if (isCurrent()) setProducts(next); },
          onEntitlement: session.setInterstitialsSuppressed});
        const readConfiguration = encryptedHttpsCallable<Record<string, never>, unknown>(firebaseFunctions, "getCrazyGamesClientConfiguration");
        const clientConfiguration = (await readConfiguration({})).data;
        if (!isCurrent()) return;
        const rewardedEnabled = Boolean(clientConfiguration && typeof clientConfiguration === "object" &&
          "rewardedContinueEnabled" in clientConfiguration && clientConfiguration.rewardedContinueEnabled === true);
        const presenceAvailable = Boolean(clientConfiguration && typeof clientConfiguration === "object" &&
          "presenceEnabled" in clientConfiguration && clientConfiguration.presenceEnabled === true);
        if (presenceAvailable) {
          presence = createCrazyGamesPresence({uid, session, initialEnabled: preferences.presenceEnabled === true,
            persistence, isCurrent: () => isCurrent() && gate.isOpen(),
            onChange: (enabled, busy, failed) => { if (isCurrent()) setPresenceState({enabled, busy, failed}); }});
          void presence.initialize();
        }
        const capabilities: PlatformCapabilities = {
          accountManagement: {username: false, avatar: false, deletion: true},
          lifecycle: {onPause: session.sdk.onPause, onResume: session.sdk.onResume},
          matchmaking: rooms.matchmaking,
          commerce: commerce.capability,
          ...(rewardedEnabled ? {attemptRecovery: createCrazyGamesRewardedContinue(session, () => isCurrent() && gate.isOpen())} : {}),
        };
        setState({kind: "ready", uid, isCurrent, services, capabilities, persistence, initialPlayerData, gate, commerce,
          retire, retireRooms: rooms.retire, presence});
        rooms.initialize();
        const currentCommerce = commerce;
        stopCommerceResume = session.sdk.onResume(() => { if (isCurrent() && gate.isOpen()) void currentCommerce.refresh().catch(() => {}); });
        void commerce.refresh().catch(() => {});
      } catch {
        if (isCurrent()) { session.sdk.gameReady(); setState({kind: "error"}); }
        retire();
      }
    })();
    return () => { stopNative(); retire(); audio.dispose(); };
  }, [api, session, onLocaleReady]);
  const recovery = usePlayerProjectionRecovery(state.kind === "ready" ? state.persistence : null, {
    lifecycle: state.kind === "ready" ? state.capabilities.lifecycle : undefined,
    canRecover: () => state.kind === "ready" && state.isCurrent() && state.gate.isOpen(),
  });
  const reportActivity = useCallback((value: boolean) => { setPlaying(value); session.onGameplayActivityChange(value); }, [session]);
  const copy = crazyGamesHostedCopy[locale];
  if (state.kind !== "ready") return <main className="yt-shell yt-center" aria-busy={state.kind === "loading"}>
    <h1>{youtubeText(locale, "title")}</h1>
    <p role={state.kind === "loading" ? "status" : "alert"}>{state.kind === "loading" ? youtubeText(locale, "loading") : copy.unavailable}</p>
    {state.kind !== "loading" && <button className="yt-primary" onClick={() => window.location.reload()}>{youtubeText(locale, "retry")}</button>}
  </main>;
  const saveProjection = (update: PlayerDataUpdate) => { if (state.isCurrent()) void state.persistence.update(update).catch(() => {}); };
  return <div className="crazygames-online-shell">
    <PlayerSaveRecoveryLayout recovery={recovery}>
      <PlayHostApp session={createHostedPlaySession({hostServices: state.services, platformCapabilities: state.capabilities,
        platformPlayerId: state.uid, registrationName: user.username, initialPlayerData: state.initialPlayerData,
        platformProducts: products, platformPurchase: state.commerce.requestPurchase, accountDeletionServiceGate: state.gate,
        externalInteractionBlocked: native.paused, onPlayerDataChange: saveProjection,
        initialRaceChallengeId: challengeId, initialRaceLobby: api.game.isInstantMultiplayer === true,
        initialRaceFriendLobby: api.game.isInstantMultiplayer === true && !challengeId,
        onPresenceStateChange: state.presence?.setState,
        raceAvailable: true, economyAvailable: true, raceLocalePolicy: "all"})}
        onPlayable={session.sdk.gameReady} onStartupUnavailable={session.sdk.gameReady}
        onGameplayActivityChange={reportActivity}
        onAuthoritativeComplete={async (input, result) => {
          if (!state.isCurrent()) return;
          session.queueMidgame();
          try {
            api.game.setGameContext({mode: input.gameMode, locale});
            const profile = await state.services.loadProfile(state.uid);
            if (!state.isCurrent() || !profile) return;
            session.onHostedCompletionCommitted({kind: result.isCorrect ? "win" : "loss", totalWins: profile.totalWins ?? profile.wins,
              newlyUnlockedAchievementIds: result.newlyUnlockedAchievementIds});
          } catch { /* Optional native telemetry cannot interrupt the authoritative result. */ }
        }}
        onBeforeResultDismiss={session.onBeforeResultDismiss}
        onAccountDeletionRequested={async () => {
          state.gate.close(); state.commerce.retire(); state.retireRooms();
          await state.presence?.retire();
          await state.persistence.closeAndFlush();
        }}
        onAccountDeleted={async () => {
          await state.persistence.clear(); clearBrowserPlayerState();
          if (session.isCurrent()) { setState({kind: "deleted"}); session.onGameplayActivityChange(false); }
          state.retire();
        }} />
    </PlayerSaveRecoveryLayout>
    {shareLink && <div className="crazygames-invite-link">
      <input value={shareLink} readOnly aria-label={copy.copyLink} onFocus={event => event.currentTarget.select()} />
      <button type="button" disabled={native.paused} onClick={() => {
        void navigator.clipboard.writeText(shareLink).then(() => setCopied(true)).catch(() => setCopied(false));
      }}>{copy.copyLink}</button>
      {copied && <p role="status">{copy.copied}</p>}
    </div>}
    {!playing && <>
      {state.presence && <label className="crazygames-presence"><input type="checkbox" checked={presenceState.enabled}
        disabled={native.paused || presenceState.busy} onChange={() => { void state.presence?.toggle().catch(() => {}); }} />{copy.presence}</label>}
      {state.presence && presenceState.failed && <p className="crazygames-notice" role="status">{youtubeText(locale, "operationFailed")}</p>}
      <CrazyGamesMenu session={session} locale={locale} disabled={native.paused} showBanner={native.bannerAvailable} />
    </>}
  </div>;
}
