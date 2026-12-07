import {StrictMode, useSyncExternalStore} from "react";
import {flushSync} from "react-dom";
import {BridgeStartupRecovery} from "../../../../src/app/components/recovery/BridgeStartupRecovery";
import {createRoot} from "react-dom/client";
import {createWebLocalPort} from "./WebLocalPort";
import {createGoogleH5Ads} from "./GoogleH5Ads";
import {WebPlatformEntry} from "./WebPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./web.css";

const root = document.getElementById("root");
if (!root) throw new Error("web-root-missing");
const local = createWebLocalPort(flushSync, () => [...root.querySelectorAll<HTMLMediaElement>("audio,video")]
  .some(media => !media.paused && !media.muted && media.volume > 0));
const ads = __WEB_H5_APPROVED__ && __WEB_H5_CONFIG__.status === "approved" ? createGoogleH5Ads(__WEB_H5_CONFIG__, local) : undefined;
function WebRuntime() {
  const paused = useSyncExternalStore(local.subscribe, local.isPaused);
  const failed = useSyncExternalStore(local.subscribe, local.needsReload);
  if (failed) return <BridgeStartupRecovery />;
  return <div inert={paused}><WebPlatformEntry sdk={local.sdk} lifecycle={local.lifecycle}
    externalInteractionBlocked={paused} beforeResultContinue={ads?.beforeResultContinue}
    requestRewardedContinue={ads?.requestRewardedContinue} /></div>;
}
const reactRoot = createRoot(root);
reactRoot.render(<StrictMode><WebRuntime /></StrictMode>);
if (import.meta.hot) import.meta.hot.dispose(() => {ads?.dispose(); local.dispose(); reactRoot.unmount();});
