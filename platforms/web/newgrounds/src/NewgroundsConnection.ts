import {createNewgroundsApi, NewgroundsApiError, type NewgroundsSession, type NewgroundsUser} from "./newgroundsApi";
import type {NewgroundsConfig} from "./newgroundsConfig";

export type AccountScope = Readonly<{user: NewgroundsUser | null; sessionId: string | null; revision: number}>;
export type ConnectionView = Readonly<{scope: AccountScope; paused: boolean; loginPending: boolean; loginAvailable: boolean; failed: boolean}>;

/** Validates Passport before changing account ownership; no session credential leaves this controller. */
export function createNewgroundsConnection(config: NewgroundsConfig) {
  const api = createNewgroundsApi(config);
  let scope: AccountScope = {user: null, sessionId: null, revision: 0};
  let session: NewgroundsSession | null = null;
  let busy = Boolean(config.appId), loginPending = false, failed = false, disposed = false;
  let generation = 0, checking = false;
  let loginDeadline = 0, lastCheckedAt = 0;
  const listeners = new Set<() => void>();
  const publish = () => { if (!disposed) for (const listener of listeners) listener(); };
  const view = (): ConnectionView => ({scope, paused: busy || loginPending || document.visibilityState !== "visible",
    loginPending, loginAvailable: Boolean(session?.passportUrl) && !busy, failed});
  const adopt = (next: NewgroundsSession | null) => {
    if (scope.user?.id !== next?.user?.id || scope.sessionId !== (next?.id ?? null)) {
      scope = {user: next?.user ?? null, sessionId: next?.id ?? null, revision: scope.revision + 1};
    }
    session = next;
  };
  const reportFailure = (error: unknown) => {
    failed = true;
    if (error instanceof NewgroundsApiError && [104, 110, 111].includes(error.code)) {
      generation++;
      adopt(null);
      loginPending = false;
      busy = false;
    }
    publish();
  };
  async function connect(initialId?: string) {
    if (!config.appId || disposed) return;
    const attempt = ++generation;
    busy = true; failed = false; publish();
    try {
      let next: NewgroundsSession;
      try { next = initialId ? await api.checkSession(initialId) : await api.startSession(); }
      catch (error) {
        if (!(error instanceof NewgroundsApiError) || ![104, 110, 111].includes(error.code) || !initialId) throw error;
        next = await api.startSession();
      }
      if (disposed || attempt !== generation) return;
      adopt(next);
    } catch {
      if (disposed || attempt !== generation) return;
      failed = true; adopt(null);
    } finally {
      if (!disposed && attempt === generation) { busy = false; publish(); }
    }
  }
  async function check() {
    if (disposed || checking || busy || !session || document.visibilityState !== "visible" || Date.now() - lastCheckedAt < 5_000) return;
    lastCheckedAt = Date.now();
    const attempt = generation, id = session.id;
    checking = true; busy = true; publish();
    try {
      const next = await api.checkSession(id);
      if (disposed || attempt !== generation) return;
      adopt(next);
      if (next.user) loginPending = false;
      failed = false;
    } catch (error) {
      if (!disposed && attempt === generation) {
        // A signed-in game never continues with an unverified account after a failed recheck.
        if (scope.user) { adopt(null); loginPending = false; }
        reportFailure(error);
      }
    } finally {
      checking = false;
      if (!disposed && attempt === generation) { busy = false; publish(); }
    }
  }
  async function logout() {
    const id = session?.id;
    const attempt = ++generation;
    adopt(null); loginPending = false; busy = true; failed = false; publish();
    try { if (id) await api.endSession(id); }
    catch { if (attempt === generation) failed = true; }
    if (disposed || attempt !== generation) return;
    busy = false; publish();
    // Do not immediately start another session: a failed remote logout must never silently sign back in.
  }
  const focus = () => { if (session) void check(); else publish(); };
  const visibility = () => { publish(); if (document.visibilityState === "visible") focus(); };
  const timer = window.setInterval(() => {
    if (loginPending) {
      if (Date.now() > loginDeadline) void logout();
      else void check();
    }
  }, 5_000);
  const keepAlive = window.setInterval(() => {
    if (!session || !scope.user || document.visibilityState !== "visible" || busy) return;
    const id = session.id, attempt = generation;
    void api.ping(id).catch(error => { if (!disposed && attempt === generation) reportFailure(error); });
  }, 300_000);
  window.addEventListener("focus", focus);
  window.addEventListener("pageshow", focus);
  document.addEventListener("visibilitychange", visibility);
  return {
    api, view, reportFailure,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    isCurrent: (candidate: AccountScope) => !disposed && scope === candidate,
    start() {
      const url = new URL(window.location.href);
      const initialId = url.searchParams.get("ngio_session_id");
      if (initialId) {
        url.searchParams.delete("ngio_session_id");
        try { window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`); } catch { /* Embedded host may own navigation. */ }
      }
      void connect(initialId && initialId.length <= 1024 ? initialId : undefined);
    },
    retry: () => { void connect(); },
    login() {
      if (!session?.passportUrl || busy || loginPending || scope.user) return;
      // Keep this synchronous with the player's click; Passport handles all credential entry.
      try { window.open(session.passportUrl, "_blank", "noopener,noreferrer"); }
      catch (error) { reportFailure(error); return; }
      loginPending = true; failed = false; loginDeadline = Date.now() + 300_000; publish();
    },
    logout: () => { void logout(); },
    dispose() {
      disposed = true; generation++;
      clearInterval(timer); clearInterval(keepAlive);
      window.removeEventListener("focus", focus);
      window.removeEventListener("pageshow", focus);
      document.removeEventListener("visibilitychange", visibility);
      listeners.clear();
    },
  };
}
export type NewgroundsConnection = ReturnType<typeof createNewgroundsConnection>;
