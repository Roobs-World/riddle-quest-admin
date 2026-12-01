import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {createWebLocalPort} from "./WebLocalPort";
import {createGoogleH5Ads} from "./GoogleH5Ads";
import {WebPlatformEntry} from "./WebPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./web.css";

const root = document.getElementById("root");
if (!root) throw new Error("web-root-missing");
const local = createWebLocalPort();
const ads = __WEB_H5_APPROVED__ && __WEB_H5_CONFIG__.status === "approved" ? createGoogleH5Ads(__WEB_H5_CONFIG__, local) : undefined;
createRoot(root).render(<StrictMode><WebPlatformEntry sdk={local.sdk} beforeResultContinue={ads?.beforeResultContinue} /></StrictMode>);
