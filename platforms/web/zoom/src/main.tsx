import {createRoot} from "react-dom/client";
import {createZoomRuntime} from "./zoomSdk";
import {parseYouTubeSave} from "../../../../src/gameplay/persistence/localSave";
import {youtubeContentVersion} from "../../../../src/content/browser/bundledContent";
import {ZoomGame, ZoomStartup} from "./ZoomGame";
import "../../../../src/gameplay/styles/local-game.css";
import "./zoom.css";

const container = document.getElementById("root");
if (!container) throw new Error("zoom-root-missing");
const root = createRoot(container);
root.render(<ZoomStartup />);
void createZoomRuntime().then(async runtime => {
  try {
    const parsed = parseYouTubeSave(await runtime.sdk.loadData(), youtubeContentVersion);
    if (parsed.kind !== "empty" && parsed.kind !== "valid") throw new Error("zoom-save-unreadable");
  } catch {
    runtime.dispose();
    root.render(<ZoomStartup failure="save" />);
    return;
  }
  root.render(<ZoomGame runtime={runtime} />);
  if (import.meta.hot) import.meta.hot.dispose(() => { root.unmount(); runtime.dispose(); });
}).catch(() => root.render(<ZoomStartup failure="sdk" />));
