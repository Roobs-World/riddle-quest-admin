import {useCallback, useEffect, useState, useSyncExternalStore} from "react";
import {PlayHostApp} from "../../../../src/app/components/PlayHostApp";
import {createHostedPlaySession} from "../../../../src/app/session/HostedPlaySession";
import {createFirebaseHostServices} from "../../../../src/platform/firebase/browserHostServices";
import type {HostServices, ProductSummary} from "../../../../src/platform/contracts/hostServices";
import type {PlatformCapabilities, PlayerData, PlayerDataUpdate} from "../../../../src/platform/contracts/capabilities";
import {PlayerProjectionPersistence} from "../../../../src/accounts/browser/playerState/PlayerProjectionPersistence";
import {usePlayerProjectionRecovery} from "../../../../src/accounts/hooks/usePlayerProjectionRecovery";
import {PlayerSaveRecoveryLayout} from "../../../../src/accounts/components/recovery/PlayerSaveRecoveryLayout";
import {applyPlayerPreferences, clearBrowserPlayerState, installBrowserPlayerStateMutationGuard, subscribeToPlayerPreferenceChanges} from "../../../../src/settings/browser/playerPreferences";
import {tr, useLocale} from "../../../../src/localization/browser/i18n";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {DiscordNativeSession} from "./nativeSession";
import {createDiscordStorage} from "./storage";
import {createDiscordMatchmaking} from "./matchmaking";
import {discordAdjustmentCopy} from "./commerce/adjustmentCopy";
import {createDiscordCommerce} from "./commerce/commerce";
import "../../../../src/app/styles/game.css";
import "./discord.css";
type Owner = {uid: string; accountGeneration: number; discordUserId: string; retire(): void};
type Ready = {kind: "ready"; services: HostServices; persistence: PlayerProjectionPersistence; initial: PlayerData | null;
  capabilities: PlatformCapabilities; gate: ReturnType<typeof createDiscordStorage>["gate"]; commerce: ReturnType<typeof createDiscordCommerce>};
export default function DiscordHostedGame({owner, native, locale, onDeleted}: {owner: Owner; native: DiscordNativeSession; locale: string; onDeleted(): void}) {
  const [state, setState] = useState<Ready | {kind: "loading" | "error"}>({kind: "loading"});
  const [initialRaceLobby] = useState(() => native.getSnapshot().participants.length > 1);
  const [purchaseDebt, setPurchaseDebt] = useState(0);
  const [products, setProducts] = useState<ProductSummary[]>([]); const [notice, setNotice] = useState(false);
  const currentLocale = useLocale(); const nativeState = useSyncExternalStore(native.subscribe, native.getSnapshot);
  useEffect(() => {
    let active = true; let persistence: PlayerProjectionPersistence | undefined; let commerce: ReturnType<typeof createDiscordCommerce> | undefined;
    let stopPreferences = () => {}, stopGuard = () => {}, stopResume = () => {};
    const current = () => active && native.isCurrent();
    void (async () => {try {
      const {storage, gate} = createDiscordStorage(current);
      const [preferences, initial] = await Promise.all([storage.readPreferences(), storage.readPlayerData()]); if (!current()) return;
      clearBrowserPlayerState(); applyPlayerPreferences({...preferences, locale: resolveYouTubeLocale(preferences.locale ?? locale)});
      stopGuard = installBrowserPlayerStateMutationGuard(() => current() && gate.isOpen!());
      persistence = new PlayerProjectionPersistence(storage, initial, preferences, gate); const saves = persistence;
      stopPreferences = subscribeToPlayerPreferenceChanges(change => {if (current() && gate.isOpen!()) void saves.updatePreferences(change).catch(() => {});});
      const services = createFirebaseHostServices();
      commerce = createDiscordCommerce({sdk: native.sdk, isCurrent: () => current() && gate.isOpen!(), runDialog: native.runDialog,
        refreshProfile: () => services.loadProfile(owner.uid), onAdjustment: value => {if (current()) setPurchaseDebt(value);}, onProducts: value => {if (current()) setProducts(value);}});
      const capabilities: PlatformCapabilities = {accountManagement: {username: false, avatar: false, deletion: true}, lifecycle: native.lifecycle,
        matchmaking: createDiscordMatchmaking(native, owner.uid, () => current() && gate.isOpen!()), commerce: commerce.capability};
      setState({kind: "ready", services, persistence, initial, capabilities, gate, commerce});
      const shop = commerce; stopResume = native.lifecycle.onResume!(() => {if (current() && gate.isOpen!()) void shop.refresh().catch(() => {});});
      void commerce.refresh().catch(() => {});
    } catch {if (current()) setState({kind: "error"});}})();
    return () => {active = false; commerce?.retire(); stopResume(); stopPreferences(); stopGuard(); persistence?.detachRecovery(); void persistence?.closeAndFlush().catch(() => {});};
  }, [native, owner, locale]);
  const presence = useCallback((state: "online" | "playing" | "racing") => native.setPlaying(state !== "online"), [native]);
  const recovery = usePlayerProjectionRecovery(state.kind === "ready" ? state.persistence : null, {lifecycle: native.lifecycle,
    canRecover: () => native.isCurrent() && state.kind === "ready" && state.gate.isOpen!()});
  const save = useCallback((update: PlayerDataUpdate) => {if (state.kind === "ready" && state.gate.isOpen!()) void state.persistence.update(update).catch(() => {});}, [state]);
  if (state.kind !== "ready") return <main className="discord-start"><p role="status">{youtubeText(resolveYouTubeLocale(locale), state.kind === "loading" ? "loading" : "loadFailed")}</p></main>;
  return <div className="discord-host">
    <header className="discord-native" inert={nativeState.paused}>
      <span>Riddle Quest · Discord</span>
      <ul aria-label={tr("RaceTo10.CHOOSE_CONTEXT")}>{nativeState.participants.slice(0, 8).map(player => <li key={player.id}>{player.nickname || player.global_name || player.username}</li>)}</ul>
      {nativeState.inviteAvailable && <button type="button" onClick={() => {setNotice(false); void native.invite().catch(() => setNotice(true));}}>{tr("RaceTo10.CHOOSE_CONTEXT")}</button>}
      <button type="button" onClick={() => {setNotice(false); void native.share(tr("RaceTo10.LIVE_INVITE_MESSAGE", {name: "Riddle Quest"})).catch(() => setNotice(true));}}>{tr("RaceTo10.CHALLENGE_FRIEND")}</button>
      {purchaseDebt > 0 && <p role="status">{discordAdjustmentCopy(currentLocale, purchaseDebt)}</p>}
      {notice && <p role="status">{youtubeText(resolveYouTubeLocale(currentLocale), "operationFailed")}</p>}
    </header>
    <PlayerSaveRecoveryLayout recovery={recovery}>
      <PlayHostApp session={createHostedPlaySession({hostServices: state.services, hostConfigurationWarning: null,
        initialGameMode: "classic", initialRaceInbox: false, initialRaceLobby,
        onPresenceStateChange: presence, externalInteractionBlocked: nativeState.paused, platformCapabilities: state.capabilities, platformPlayerId: owner.uid,
        platformProducts: products, platformPurchase: state.commerce.requestPurchase, initialPlayerData: state.initial,
        onPlayerDataChange: save, accountDeletionServiceGate: state.gate, raceAvailable: true, economyAvailable: true, raceLocalePolicy: "all"})}
        onAccountDeletionRequested={async () => {state.commerce.retire(); await state.persistence.closeAndFlush(); state.gate.close();}}
        onAccountDeleted={async () => {await state.persistence.clear(); clearBrowserPlayerState(); owner.retire(); native.retire(); onDeleted();}} />
    </PlayerSaveRecoveryLayout>
  </div>;
}
