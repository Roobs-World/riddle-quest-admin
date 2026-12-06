import {secureNonce} from "./secureNonce";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import {AIRCONSOLE_SCREEN, createAirConsole, record} from "./airconsoleApi";
import {createAirConsoleCloud} from "./airconsoleCloud";
import {createAirConsoleAds} from "./airconsoleAds";
import {createRemoteRegistry} from "./remoteRegistry";

export function createScreenRuntime() {
  const api = createAirConsole("landscape");
  let gameLocale = resolveYouTubeLocale(navigator.language);
  let ready = false, disposed = false, platformPaused = false, adPaused = false, adFatal = false, fatal = false;
  type Owner = {device: number; uid: string; lifetime: object; sdk: YouTubeSdkPort; requestBreak: () => Promise<void>};
  let owner: Owner | null = null;
  let cloud: ReturnType<typeof createAirConsoleCloud> | null = null;
  let epoch = secureNonce();
  const clients = new Map<number, {nonce: string; sequence: number; seen: number; visible: boolean}>();
  const listeners = new Set<() => void>(), pauseListeners = new Set<() => void>(), resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();
  let snapshot: Readonly<{ready: boolean; paused: boolean; failed: boolean; owner: Owner | null; locale: typeof gameLocale}> = {ready: false, paused: true, failed: false, owner: null, locale: gameLocale};
  const send = () => {
    if (!ready || disposed) return;
    const view = registry.view();
    for (const device of api.getControllerDeviceIds()) {
      const client = clients.get(device);
      api.message(device, {rq: 1, kind: "state", epoch, nonce: client?.nonce ?? "", master: owner?.device === device,
        ready, locale: gameLocale, paused: snapshot.paused, failed: fatal, view: owner?.device === device ? view : null});
    }
  };
  const registry = createRemoteRegistry(send);
  const publish = () => {
    if (disposed) return;
    const client = owner ? clients.get(owner.device) : undefined;
    const admitted = ready && owner && api.getControllerDeviceIds().includes(owner.device) && api.getMasterControllerDeviceId() === owner.device && api.getUID(owner.device) === owner.uid;
    const paused = fatal || !admitted || !client || !client.visible || Date.now() - client.seen > 8_000 || platformPaused || adPaused || document.hidden;
    const changed = paused !== snapshot.paused;
    if (snapshot.ready !== ready || snapshot.owner !== owner || snapshot.failed !== fatal || snapshot.locale !== gameLocale || changed) {
      snapshot = {ready, owner, failed: fatal, paused, locale: gameLocale};
      if (changed) {
        for (const listener of audioListeners) listener(!paused);
        for (const listener of paused ? pauseListeners : resumeListeners) listener();
      }
      for (const listener of listeners) listener();
    }
    send();
  };
  const onFatal = () => {fatal = true; publish();};
  const ads = createAirConsoleAds(api, {
    canRequest: () => {publish(); return !disposed && ready && !snapshot.paused && !fatal;},
    setPaused: paused => {adPaused = paused; publish();},
    onFatal: () => {adFatal = true; onFatal();},
  });
  const reconcile = () => {
    if (!ready || disposed) return;
    const devices = api.getControllerDeviceIds();
    const master = api.getMasterControllerDeviceId();
    const device = typeof master === "number" && devices.includes(master) ? master : undefined;
    const uid = device === undefined ? "" : api.getUID(device);
    if (device === undefined || typeof uid !== "string" || !uid || uid.length > 256) {publish(); return;}
    if (owner?.uid !== uid) {
      cloud?.dispose(); registry.clear(); pauseListeners.clear(); resumeListeners.clear(); audioListeners.clear();
      epoch = secureNonce(); fatal = adFatal;
      const lifetime = {};
      const owns = () => !disposed && owner?.lifetime === lifetime;
      cloud = createAirConsoleCloud(api, uid, owns, onFatal);
      const sessionCloud = cloud;
      const language = api.getLanguage(AIRCONSOLE_SCREEN) || "en";
      gameLocale = resolveYouTubeLocale(language);
      const sdk: YouTubeSdkPort = {
        inPlayablesEnvironment: false,
        firstFrameReady() {}, gameReady() {if (owns()) api.setCustomDeviceState({rq: 1, ready: true});},
        loadData: () => sessionCloud.load(), saveData: value => sessionCloud.save(value),
        getLanguage: async () => language,
        isAudioEnabled: () => !snapshot.paused,
        onAudioEnabledChange(callback) {audioListeners.add(callback); callback(!snapshot.paused); return () => {audioListeners.delete(callback);};},
        onPause(callback) {pauseListeners.add(callback); if (snapshot.paused) callback(); return () => {pauseListeners.delete(callback);};},
        onResume(callback) {resumeListeners.add(callback); if (!snapshot.paused) callback(); return () => {resumeListeners.delete(callback);};},
        logError() {}, logWarning() {},
      };
      owner = {device, uid, lifetime, sdk, requestBreak: () => ads.request(owns)};
    } else if (owner.device !== device) {epoch = secureNonce(); owner = {...owner, device};}
    publish();
  };
  api.onReady = () => {ready = true; reconcile();};
  api.onConnect = reconcile;
  api.onDisconnect = device => {clients.delete(device); reconcile();};
  api.onDeviceStateChange = reconcile;
  api.onPremium = reconcile;
  api.onPause = () => {platformPaused = true; publish();};
  api.onResume = () => {platformPaused = false; reconcile();};
  api.onAdShow = () => ads.shown();
  api.onAdComplete = shown => {ads.completed(shown); reconcile();};
  api.onPersistentDataLoaded = data => cloud?.loaded(data);
  api.onPersistentDataStored = uid => cloud?.stored(uid);
  api.onSetSafeArea = area => {
    if (![area.top, area.left, area.bottom, area.right].every(value => Number.isFinite(value) && value >= 0 && value <= 1) || area.bottom <= area.top || area.right <= area.left) return;
    const frame = document.getElementById("root");
    if (frame) {frame.style.padding = `${area.top * 100}vh ${(1 - area.right) * 100}vw ${(1 - area.bottom) * 100}vh ${area.left * 100}vw`;}
  };
  api.onMessage = (device, message) => {
    if (!ready || disposed || !api.getControllerDeviceIds().includes(device) || !record(message) || message.rq !== 1) return;
    if (message.kind === "hello" && typeof message.nonce === "string" && /^[a-f0-9-]{36}$/.test(message.nonce)) {
      const previous = clients.get(device);
      if (previous?.nonce !== message.nonce) clients.set(device, {nonce: message.nonce, sequence: 0, seen: Date.now(), visible: true});
      reconcile(); return;
    }
    const client = clients.get(device);
    if (!client || message.nonce !== client.nonce || !Number.isSafeInteger(message.sequence) || (message.sequence as number) <= client.sequence) return;
    client.sequence = message.sequence as number; client.seen = Date.now();
    if (message.kind === "heartbeat" && typeof message.visible === "boolean") {client.visible = message.visible; reconcile(); return;}
    if (message.kind === "reload" && message.epoch === epoch && owner?.device === device && api.getMasterControllerDeviceId() === device && fatal) {window.location.reload(); return;}
    if (message.kind !== "action" || message.epoch !== epoch || owner?.device !== device || api.getMasterControllerDeviceId() !== device || snapshot.paused || fatal) {send(); return;}
    if (typeof message.id !== "string" || !Number.isSafeInteger(message.revision) || (message.text !== undefined && typeof message.text !== "string")) return;
    registry.invoke(message.id, message.revision as number, message.text as string | undefined);
    send();
  };
  const onVisibility = () => publish();
  document.addEventListener("visibilitychange", onVisibility);
  const heartbeat = window.setInterval(publish, 2000);
  const startupTimeout = window.setTimeout(() => {if (!ready) onFatal();}, 15000);
  return {
    registry,
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {listeners.add(listener); return () => {listeners.delete(listener);};},
    dispose() {
      disposed = true; ads.dispose(); cloud?.dispose(); registry.clear(); api.destroy();
      window.clearInterval(heartbeat); window.clearTimeout(startupTimeout);
      document.removeEventListener("visibilitychange", onVisibility);
      listeners.clear(); pauseListeners.clear(); resumeListeners.clear(); audioListeners.clear(); clients.clear();
    },
  };
}
export type ScreenRuntime = ReturnType<typeof createScreenRuntime>;
