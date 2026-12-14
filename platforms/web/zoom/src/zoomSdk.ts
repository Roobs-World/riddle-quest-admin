import zoomSdk from "@zoom/appssdk";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";

export const zoomCapabilities = ["shareApp", "onAppVisibilityChange", "onRunningContextChange", "onMyUserContextChange"] as const;
type Configuration = Awaited<ReturnType<typeof zoomSdk.config>>;
type Snapshot = Readonly<{paused: boolean; canShare: boolean; failed: boolean}>;
const saveKey = "riddle-quest:zoom:device-save-v1";

/** No Zoom identity or meeting data enters the local game or save key. */
export async function createZoomRuntime() {
  let configuration: Configuration;
  let disposed = false;
  let configuring = true;
  let failed = false;
  let nativeVisible = true;
  let pageVisible = true;
  let focused = document.hasFocus();
  let snapshot: Snapshot = {paused: true, canShare: false, failed: false};
  const subscribers = new Set<() => void>();
  const pauses = new Set<() => void>();
  const resumes = new Set<() => void>();
  const supported = (api: typeof zoomCapabilities[number]) => !configuration.unsupportedApis.includes(api);
  const publish = () => {
    const paused = configuring || failed || !nativeVisible || !pageVisible || document.hidden || !focused;
    const canShare = !paused && supported("shareApp") && ["inMeeting", "inWebinar"].includes(configuration.runningContext);
    if (snapshot.paused === paused && snapshot.canShare === canShare && snapshot.failed === failed) return;
    const changed = snapshot.paused !== paused;
    snapshot = {paused, canShare, failed};
    if (changed) for (const listener of paused ? pauses : resumes) listener();
    for (const listener of subscribers) listener();
  };
  // config is the first native SDK operation; a regular browser cannot start gameplay.
  configuration = await zoomSdk.config({version: "0.16", capabilities: [...zoomCapabilities], timeout: 10_000});
  const nativeStops: Array<() => void> = [];
  const removeNative = () => {
    for (const stop of nativeStops.splice(0)) stop();
  };
  let refreshPending = false;
  let refreshRunning = false;
  const refresh = () => {
    if (disposed) return;
    refreshPending = true;
    configuring = true;
    publish();
    if (refreshRunning) return;
    refreshRunning = true;
    void (async () => {
      try {
        while (refreshPending && !disposed) {
          refreshPending = false;
          configuration = await zoomSdk.config({version: "0.16", capabilities: [...zoomCapabilities], timeout: 10_000});
          if (!disposed) installNative();
        }
      } catch { failed = true; }
      finally { refreshRunning = false; configuring = false; if (!disposed) publish(); }
    })();
  };
  const onVisibility = (event: {visible: boolean}) => { nativeVisible = event.visible; publish(); };
  const installNative = () => {
    removeNative();
    if (!supported("onAppVisibilityChange")) nativeVisible = true;
    if (supported("onAppVisibilityChange")) {
      zoomSdk.onAppVisibilityChange(onVisibility);
      nativeStops.push(() => zoomSdk.removeEventListener("onAppVisibilityChange", onVisibility));
    }
    if (supported("onRunningContextChange")) {
      zoomSdk.onRunningContextChange(refresh);
      nativeStops.push(() => zoomSdk.removeEventListener("onRunningContextChange", refresh));
    }
    if (supported("onMyUserContextChange")) {
      zoomSdk.onMyUserContextChange(refresh);
      nativeStops.push(() => zoomSdk.removeEventListener("onMyUserContextChange", refresh));
    }
  };
  try { installNative(); } catch (error) { removeNative(); throw error; }
  const onFocus = () => { focused = true; publish(); };
  const onBlur = () => { focused = false; publish(); };
  const onPageHide = () => { pageVisible = false; publish(); };
  const onPageShow = () => { pageVisible = true; focused = document.hasFocus(); publish(); };
  window.addEventListener("focus", onFocus);
  window.addEventListener("blur", onBlur);
  window.addEventListener("pagehide", onPageHide);
  window.addEventListener("pageshow", onPageShow);
  document.addEventListener("visibilitychange", publish);
  focused = document.hasFocus();
  configuring = false;
  publish();
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: false,
    firstFrameReady() {}, gameReady() {},
    async loadData() { return localStorage.getItem(saveKey) ?? ""; },
    async saveData(data) { localStorage.setItem(saveKey, data); },
    async getLanguage() { return navigator.language || "en"; },
    isAudioEnabled: () => true,
    onAudioEnabledChange: () => () => {},
    onPause(listener) { pauses.add(listener); if (snapshot.paused) listener(); return () => { pauses.delete(listener); }; },
    onResume(listener) { resumes.add(listener); if (!snapshot.paused) listener(); return () => { resumes.delete(listener); }; },
    logError() {}, logWarning() {},
  };
  return {
    sdk,
    subscribe(listener: () => void) { subscribers.add(listener); return () => { subscribers.delete(listener); }; },
    getSnapshot: () => snapshot,
    share() {
      if (disposed || !snapshot.canShare) return Promise.reject(new Error("zoom-share-unavailable"));
      return zoomSdk.shareApp({action: "start", withSound: false}).then(result => {
        if (result.message !== "Success") throw new Error("zoom-share-failed");
      });
    },
    dispose() {
      disposed = true;
      removeNative();
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      document.removeEventListener("visibilitychange", publish);
      subscribers.clear(); pauses.clear(); resumes.clear();
    },
  };
}
export type ZoomRuntime = Awaited<ReturnType<typeof createZoomRuntime>>;
