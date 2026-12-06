import {DISABLED_AD_STATE, permitsInterstitial, type NativeAds, type NativeAdState} from "./adContracts";

type Owner = Readonly<{uid: string; token: string}>;
type Options = Readonly<{
  native: NativeAds;
  currentUid(): string | null;
  loadUserDocument(uid: string): Promise<Record<string, unknown> | null>;
  foreground(): boolean;
  onPresentation(presenting: boolean): void;
}>;
let nextLifetime = 0;
/** Scope admission and asynchronous work to one verified account lifetime. */
export function createAndroidAdController(options: Options) {
  let owner: Owner | null = null;
  let disposed = false;
  let state = DISABLED_AD_STATE;
  let preload: Promise<void> | null = null;
  let busy = false;
  const listeners = new Set<() => void>();
  const current = (expected: Owner) => !disposed && owner === expected && options.currentUid() === expected.uid && options.foreground();
  const publish = (next: NativeAdState) => {
    if (disposed) return;
    const changedAdmission = (!state.canRequestAds || state.presenting) && next.canRequestAds && !next.presenting;
    state = next;
    options.onPresentation(next.presenting);
    for (const listener of listeners) listener();
    if (changedAdmission) void Promise.resolve().then(prepare);
  };
  const unsubscribe = options.native.subscribe(publish);
  const eligible = async (expected: Owner): Promise<boolean> => {
    if (!current(expected) || state.mode === "disabled" || !state.canRequestAds || state.presenting || state.recoveryRequired) return false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const document = await Promise.race([
        options.loadUserDocument(expected.uid),
        new Promise<null>(resolve => {timer = setTimeout(() => resolve(null), 1500);}),
      ]);
      return current(expected) && state.canRequestAds && !state.presenting && !state.recoveryRequired && permitsInterstitial(document, expected.uid);
    } catch {return false;} finally {clearTimeout(timer);}
  };
  const prepare = (): Promise<void> => {
    if (preload) return preload;
    const expected = owner;
    const work = (async () => {
      if (!expected || busy || !await eligible(expected)) return;
      if (current(expected)) await options.native.preload(expected.token).catch(() => false);
    })();
    preload = work;
    void work.finally(() => {if (preload === work) preload = null;});
    return work;
  };
  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {listeners.add(listener); return () => {listeners.delete(listener);};},
    async start() {try {publish(await options.native.gatherConsent());} catch {publish(DISABLED_AD_STATE);}},
    /** Call on verified account replacement, leaving hosted solo, foreground changes and purchase changes. */
    async bind(uid: string | null) {
      owner = uid ? {uid, token: `android-ad-session-${++nextLifetime}`} : null;
      const expected = owner;
      preload = null;
      await options.native.setOwner(expected?.token ?? null).catch(() => undefined);
      if (expected && current(expected)) void prepare();
    },
    prepare,
    /** Invoked only by the authoritative result's Continue action; never requests a new ad here. */
    async atResult(): Promise<void> {
      const expected = owner;
      if (busy || !expected) return;
      busy = true;
      try {
        if (await eligible(expected) && current(expected)) await options.native.show(expected.token);
      } catch { /* Ad failures never change the authoritative game result. */ }
      finally {busy = false;}
    },
    async privacyOptions() {
      if (disposed || state.presenting || state.recoveryRequired || !state.privacyOptionsRequired || !options.foreground()) return;
      try {publish(await options.native.showPrivacyOptions());} catch { /* The native state remains authoritative. */ }
    },
    async closeForRecovery() {if (state.recoveryRequired) await options.native.closeForRecovery();},
    dispose() {
      disposed = true; owner = null; unsubscribe(); listeners.clear();
      void options.native.setOwner(null).catch(() => undefined);
    },
  };
}
export type AndroidAdController = ReturnType<typeof createAndroidAdController>;
