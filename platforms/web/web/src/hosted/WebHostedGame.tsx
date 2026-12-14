import {useEffect, useState} from "react";
import {PlayHostApp} from "../../../../../src/app/components/PlayHostApp";
import {createHostedPlaySession} from "../../../../../src/app/session/HostedPlaySession";
import {createFirebaseHostServices} from "../../../../../src/platform/firebase/browserHostServices";
import type {HostServices, ProductSummary} from "../../../../../src/platform/contracts/hostServices";
import type {PlayerData, PlatformCapabilities, LifecycleCapability} from "../../../../../src/platform/contracts/capabilities";
import {PlayerProjectionPersistence} from "../../../../../src/accounts/browser/playerState/PlayerProjectionPersistence";
import {usePlayerProjectionRecovery} from "../../../../../src/accounts/hooks/usePlayerProjectionRecovery";
import {PlayerSaveRecoveryLayout} from "../../../../../src/accounts/components/recovery/PlayerSaveRecoveryLayout";
import {applyPlayerPreferences, installBrowserPlayerStateMutationGuard, subscribeToPlayerPreferenceChanges} from "../../../../../src/settings/browser/playerPreferences";
import {resolveYouTubeLocale} from "../../../../../src/content/catalog/bundledContent";
import type {YouTubeLocale} from "../../../../../src/platform/contracts/localGamePolicy";
import {youtubeText} from "../../../../../src/localization/copy/localGameCopy";
import {clearWebBrowserPlayerState, removeDeletedWebProjection} from "./webBrowserState";
import {authenticateWeb} from "../authenticateWeb";
import type {WebCredentials} from "../identity";
import {createWebHostedStorage} from "./WebHostedStorage";
import {createWebMatchmaking} from "./webMatchmaking";
import {createWebCommerce} from "./webCommerce";
import {webAccountCopy} from "../webAccountCopy";
import "../../../../../src/app/styles/game.css";

type Ready = {kind: "ready"; uid: string; services: HostServices; isCurrent: () => boolean; persistence: PlayerProjectionPersistence;
  initial: PlayerData | null; gate: ReturnType<typeof createWebHostedStorage>["gate"]; capabilities: PlatformCapabilities;
  races: ReturnType<typeof createWebMatchmaking>; commerce: ReturnType<typeof createWebCommerce>; retire: () => void};
type State = {kind: "loading" | "error" | "deleted"} | Ready;
export function WebHostedGame({credentials, locale, onLocaleReady, onExit, lifecycle, externalInteractionBlocked = false}: {credentials: WebCredentials; locale: YouTubeLocale;
  onLocaleReady: (locale: YouTubeLocale) => void; onExit: () => void; lifecycle?: LifecycleCapability; externalInteractionBlocked?: boolean}) {
  const [state, setState] = useState<State>({kind: "loading"});
  const [products, setProducts] = useState<ProductSummary[]>([]);
  const [pending, setPending] = useState<Array<{orderId: string}>>([]);
  const [pendingRevision, setPendingRevision] = useState(0);
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    let active = true;
    let identity: Awaited<ReturnType<typeof authenticateWeb>> | undefined;
    let persistence: PlayerProjectionPersistence | undefined;
    let races: ReturnType<typeof createWebMatchmaking> | undefined;
    let commerce: ReturnType<typeof createWebCommerce> | undefined;
    let stopPreferences = () => {}, stopGuard = () => {};
    const retire = () => {
      if (!active) return;
      active = false; races?.retire(); commerce?.retire(); stopPreferences(); stopGuard(); persistence?.detachRecovery();
      void persistence?.closeAndFlush().catch(() => {}); identity?.retire();
    };
    void (async () => {
      try {
        identity = await authenticateWeb(credentials, {isCurrent: () => active, onInvalidated: () => {if (active) setState({kind: "error"}); retire();}});
        if (!active) {identity.retire(); return;}
        const {storage, gate} = createWebHostedStorage({...identity, isCurrent: () => active});
        const [preferences, initial] = await Promise.all([storage.readPreferences(), storage.readPlayerData()]);
        if (!active) return;
        clearWebBrowserPlayerState();
        const nextLocale = resolveYouTubeLocale(preferences.locale ?? navigator.language);
        applyPlayerPreferences({...preferences, locale: nextLocale}); onLocaleReady(nextLocale);
        stopGuard = installBrowserPlayerStateMutationGuard(() => active && gate.isOpen());
        persistence = new PlayerProjectionPersistence(storage, initial, preferences, gate);
        const saved = persistence;
        stopPreferences = subscribeToPlayerPreferenceChanges(change => {if (active && gate.isOpen()) {void saved.updatePreferences(change).catch(() => {}); if (change.locale) onLocaleReady(resolveYouTubeLocale(change.locale));}});
        const services = createFirebaseHostServices();
        races = createWebMatchmaking({uid: identity.uid, isCurrent: () => active && gate.isOpen()});
        commerce = createWebCommerce({...identity, isCurrent: () => active && gate.isOpen()}, () => {if (active) setPendingRevision(value => value + 1);});
        setState({kind: "ready", uid: identity.uid, services, isCurrent: () => active, persistence, initial, gate, races, commerce,
          capabilities: {accountManagement: {username: true, avatar: false, deletion: true}, matchmaking: races.matchmaking}, retire});
        const catalog = await commerce.catalog().catch(() => []);
        if (active) setProducts(catalog);
      } catch {if (active) setState({kind: "error"}); retire();}
    })();
    return retire;
  }, [credentials, onLocaleReady]);
  useEffect(() => {
    if (state.kind !== "ready") return;
    let active = true;
    void state.commerce.pending().then(rows => {if (active && state.isCurrent()) setPending(rows);}).catch(() => {});
    void state.commerce.catalog().then(rows => {if (active && state.isCurrent()) setProducts(rows);}).catch(() => {});
    return () => {active = false;};
  }, [state, pendingRevision, locale]);
  const recovery = usePlayerProjectionRecovery(state.kind === "ready" ? state.persistence : null, {
    canRecover: () => state.kind === "ready" && state.isCurrent() && state.gate.isOpen(),
  });
  if (state.kind !== "ready") return <main className="yt-shell yt-center" aria-busy={state.kind === "loading"}>
    <p role={state.kind === "loading" ? "status" : "alert"}>{youtubeText(locale, state.kind === "loading" ? "loading" : "operationFailed")}</p>
    {state.kind !== "loading" && <button type="button" onClick={onExit}>{youtubeText(locale, "back")}</button>}
  </main>;
  const copy = webAccountCopy(locale);
  return <div className="web-hosted"><header className="web-header"><strong>Riddle Quest</strong><button type="button" onClick={() => {state.retire(); onExit();}}>{copy.signOut}</button></header>
    {pending.length > 0 && <aside className="web-payment-recovery"><p role="status">{copy.pending}</p><button type="button" disabled={checking} onClick={() => {
      setChecking(true);
      void (async () => {
        for (const order of pending) {
          if (!state.isCurrent()) return;
          await state.commerce.reconcile(order.orderId).catch(() => {});
        }
        if (state.isCurrent()) {await state.services.loadProfile(state.uid); setPendingRevision(value => value + 1);}
      })().finally(() => {if (state.isCurrent()) setChecking(false);});
    }}>{copy.checkPayment}</button></aside>}
    <PlayerSaveRecoveryLayout recovery={recovery}>
      <PlayHostApp session={createHostedPlaySession({hostServices: state.services, platformCapabilities: {...state.capabilities, lifecycle},
        platformPlayerId: state.uid, initialPlayerData: state.initial, accountDeletionServiceGate: state.gate,
        platformProducts: products, platformPurchase: products.length ? state.commerce.purchase : undefined,
        hostConfigurationWarning: null, initialGameMode: "classic", initialRaceInbox: false, externalInteractionBlocked,
        raceAvailable: true, economyAvailable: true, raceLocalePolicy: "all",
        onPlayerDataChange: update => {if (state.isCurrent()) void state.persistence.update(update).catch(() => {});}})}
        onAccountDeletionRequested={async () => {state.gate.close(); state.races.retire(); state.commerce.retire(); await state.persistence.closeAndFlush().catch(() => {});}}
        onAccountDeleted={() => {removeDeletedWebProjection(credentials.uid, credentials.accountGeneration); clearWebBrowserPlayerState(); setState({kind: "deleted"}); state.retire(); onExit();}} />
    </PlayerSaveRecoveryLayout></div>;
}
