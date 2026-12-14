import {FirebasePresenceTransport} from "../../../../../src/presence/FirebasePresenceTransport";
import {PlatformPresenceSession, type ActivePresenceState} from "../../../../../src/presence/PlatformPresenceSession";
import {setPresenceConsent} from "../../../../../src/platform/firebase/browserClient";
import type {PlayerProjectionPersistence} from "../../../../../src/accounts/browser/playerState/PlayerProjectionPersistence";
import type {CrazyGamesSession} from "../CrazyGamesSdkPort";

/** Ambient status is an explicit player choice; native room reporting remains separate. */
export function createCrazyGamesPresence(options: {
  uid: string; session: CrazyGamesSession; initialEnabled: boolean; persistence: PlayerProjectionPersistence;
  isCurrent: () => boolean; onChange: (enabled: boolean, busy: boolean, failed: boolean) => void;
}) {
  const presence = new PlatformPresenceSession(new FirebasePresenceTransport(options.uid), {
    sessionId: crypto.randomUUID(), platform: "crazygames",
  });
  let active = true;
  let enabled = options.initialEnabled;
  let busy = false;
  let failed = false;
  // Reconcile false as well: a previous opt-out may have persisted locally while
  // its server request failed, including when this page reloads afterwards.
  let consentPending = true;
  let operations: Promise<void> = Promise.resolve();
  let retirement: Promise<void> | undefined;
  const current = () => active && options.isCurrent();
  const publish = () => { if (current()) options.onChange(enabled, busy, failed); };
  const enqueue = (operation: () => Promise<void>) => {
    const result = operations.then(operation);
    operations = result.catch(() => {});
    return result;
  };
  const reconcile = async () => {
    if (!current()) { await presence.stop(); return; }
    if (consentPending) {
      if (!enabled) await presence.stop();
      if (!current()) return;
      await setPresenceConsent({enabled});
      consentPending = false;
    }
    if (current() && enabled && !options.session.getState().paused) await presence.start(true);
    else await presence.stop();
    // Focus may have changed while registration was in flight.
    if (!current() || options.session.getState().paused) await presence.stop();
  };
  const run = async (operation: () => Promise<void>) => {
    try { await operation(); failed = false; }
    catch { failed = true; }
    finally { publish(); }
  };
  const stopNative = options.session.subscribe(() => {
    void enqueue(() => run(reconcile));
  });
  return {
    async initialize() {
      busy = true; publish();
      await enqueue(() => run(reconcile));
      busy = false; publish();
    },
    async toggle() {
      if (busy || !current()) return;
      busy = true; publish();
      const next = !enabled;
      await enqueue(() => run(async () => {
        if (!current()) return;
        await options.persistence.updatePreferences({presenceEnabled: next});
        if (!current()) return;
        // The checkbox always reflects the persisted choice, including on a
        // failed network operation. A visible error accompanies deferred consent.
        enabled = next;
        consentPending = true;
        publish();
        await reconcile();
      }));
      busy = false; publish();
    },
    setState(state: ActivePresenceState) {
      if (current()) void enqueue(async () => { if (current()) await presence.setState(state); }).catch(() => {});
    },
    retire() {
      if (retirement) return retirement;
      active = false; stopNative();
      // Cancel registration synchronously; drain any consent/reconcile already
      // in flight before the account's deletion or final cleanup completes.
      const stop = presence.stop().then(() => ({ok: true as const}), error => ({ok: false as const, error}));
      retirement = enqueue(async () => {
        const result = await stop;
        await presence.stop();
        if (!result.ok) throw result.error;
      });
      return retirement;
    },
  };
}
