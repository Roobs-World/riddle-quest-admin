import {createHostedPlaySession} from "../../../../src/app/session/HostedPlaySession";
import {PlayerProjectionPersistence} from "../../../../src/accounts/browser/playerState/PlayerProjectionPersistence";
import type {AccountDeletionServiceGate} from "../../../../src/accounts/browser/deletion/accountDeletionServiceGate";
import type {PlatformCapabilities} from "../../../../src/platform/contracts/capabilities";
import {applyPlayerPreferences, subscribeToPlayerPreferenceChanges} from "../../../../src/settings/browser/playerPreferences";
import {LANGUAGE_OPTIONS} from "../../../../src/localization/browser/i18n";
import {initializeYandexSdk, playerIdOf, signedAssertionOf} from "./yandexSdk";
import {YandexRuntime} from "./YandexRuntime";
import {YandexPlayerStorage} from "./YandexPlayerStorage";
import type {YandexAuthorityBinding, YandexGameConfiguration} from "./yandexAuthority";

export type ConnectedYandexGame = Awaited<ReturnType<typeof connectYandexGame>>;

export async function connectYandexGame(configuration: YandexGameConfiguration, signal: AbortSignal) {
  if (!configuration.appId || !configuration.authority) throw new Error("yandex-verified-authority-unbound");
  if (signal.aborted) throw new Error("yandex-startup-retired");
  const sdk = await initializeYandexSdk(configuration.appId);
  if (signal.aborted) throw new Error("yandex-startup-retired");
  const runtime = new YandexRuntime(sdk);
  const abort = () => {void dispose().catch(() => undefined);};
  signal.addEventListener("abort", abort, {once: true});
  let binding: YandexAuthorityBinding | undefined;
  let stopPreferences: (() => void) | undefined;
  let persistence: PlayerProjectionPersistence | undefined;
  let disposed = false;
  let bindingDisposal: Promise<void> | undefined;
  const releaseBinding = () => {
    if (!binding) return Promise.resolve();
    bindingDisposal ??= Promise.resolve().then(() => binding?.dispose());
    return bindingDisposal;
  };
  const dispose = async () => {
    if (disposed) return;
    disposed = true;
    runtime.retire(); stopPreferences?.(); persistence?.detachRecovery();
    signal.removeEventListener("abort", abort);
    try {runtime.dispose();} finally {await releaseBinding();}
  };
  runtime.onRetire(() => {
    try {binding?.revoke();} finally {
      persistence?.detachRecovery(); stopPreferences?.();
      void dispose().catch(() => undefined);
    }
  });
  const startupTimer = setTimeout(abort, 30_000);
  try {
    const player = await sdk.getPlayer({signed: true});
    runtime.assertCurrent();
    const playerId = playerIdOf(player);
    const storage = new YandexPlayerStorage(player, runtime);
    await storage.load();
    const preferences = await storage.readPreferences();
    const initialPlayerData = await storage.readPlayerData();
    const assertion = signedAssertionOf(player);
    const resolved = await configuration.authority.connect({
      appId: configuration.appId,
      presentationPlayerId: playerId,
      signedPlayerAssertion: assertion,
      signal: runtime.signal,
      async refreshSignedAssertion() {
        runtime.assertCurrent();
        const refreshed = await sdk.getPlayer({signed: true});
        runtime.assertCurrent();
        if (playerIdOf(refreshed) !== playerId) {runtime.retire(); throw new Error("yandex-player-changed");}
        return signedAssertionOf(refreshed);
      },
    });
    binding = resolved;
    if (runtime.signal.aborted) {
      try {resolved.revoke();} finally {await releaseBinding();}
      throw new Error("yandex-authority-arrived-after-retirement");
    }
    const verified = resolved.verified;
    if (verified.provider !== "yandex" || verified.appId !== configuration.appId || verified.playerId !== playerId ||
        typeof verified.uid !== "string" || !verified.uid || verified.uid.length > 128 ||
        !Number.isSafeInteger(verified.generation) || verified.generation < 0) {
      throw new Error("yandex-verified-owner-mismatch");
    }
    const guard: AccountDeletionServiceGate = {
      isOpen: () => !runtime.signal.aborted && !runtime.getSnapshot().paused,
      async run(operation) {
        runtime.assertInteractive();
        const value = await operation();
        runtime.assertCurrent();
        return value;
      },
      async runExclusive() {throw new Error("yandex-authoritative-deletion-unbound");},
    };
    persistence = new PlayerProjectionPersistence(storage, initialPlayerData, preferences, {
      async run(operation) {runtime.assertCurrent(); const value = await operation(); runtime.assertCurrent(); return value;},
    });
    const playerPersistence = persistence;
    const providerLocale = LANGUAGE_OPTIONS.find(option => option.code === sdk.environment.i18n.lang)?.code ?? "en";
    applyPlayerPreferences({...preferences, locale: preferences.locale ?? providerLocale});
    stopPreferences = subscribeToPlayerPreferenceChanges(change => {
      if (!runtime.signal.aborted) void playerPersistence.updatePreferences(change).catch(() => undefined);
    });
    const capabilities: PlatformCapabilities = {
      lifecycle: runtime.lifecycle,
      accountManagement: {username: resolved.canUpdateUsername, avatar: resolved.canUpdateAvatar, deletion: false},
      ...(!player.isAuthorized() ? {accountUpgrade: {
        state: "available" as const,
        async begin() {
          runtime.assertInteractive();
          runtime.setPause("authorization", true);
          try {
            await sdk.auth.openAuthDialog();
            return {status: "success" as const, value: undefined};
          } catch {return {status: "cancelled" as const};}
          finally {runtime.retire();}
        },
      }} : {}),
    };
    let authGeneration: number | undefined;
    let authObserved = false;
    const services = {
      ...resolved.services,
      products: [],
      async requestPurchase(): Promise<never> {throw new Error("yandex-authoritative-purchases-unbound");},
      auth: {
        subscribe(listener: Parameters<typeof resolved.services.auth.subscribe>[0]) {
          runtime.assertCurrent();
          return resolved.services.auth.subscribe(snapshot => {
            if (runtime.signal.aborted) return;
            if (snapshot.user?.uid !== verified.uid ||
                (authObserved && snapshot.user.accountGeneration !== authGeneration)) {
              runtime.retire(); return;
            }
            // Firebase creation time and the provider's generation are distinct claims.
            authObserved = true; authGeneration = snapshot.user.accountGeneration;
            listener(snapshot);
          });
        },
      },
    };
    const session = createHostedPlaySession({
      hostServices: services,
      accountDeletionServiceGate: guard,
      platformProducts: [],
      platformCapabilities: capabilities,
      platformPlayerId: playerId,
      initialPlayerData,
      onPlayerDataChange: update => {void playerPersistence.update(update).catch(() => undefined);},
      raceAvailable: false,
      raceLocalePolicy: "all",
      economyAvailable: true,
    });
    runtime.admit();
    return {runtime, session, persistence: playerPersistence, dispose};
  } catch (error) {
    await dispose();
    throw error;
  } finally {clearTimeout(startupTimer);}
}
