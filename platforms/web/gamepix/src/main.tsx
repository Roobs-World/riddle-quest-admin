import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {GamePixEntry} from "./GamePixEntry";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import "../../../../src/gameplay/styles/local-game.css";
import {createGamePixSdkPort} from "./GamePixSdkPort";
import "./gamepix.css";

const root = document.getElementById("root");
if (!root) throw new Error("gamepix-root-missing");
const app = createRoot(root);
try {
  // One adapter per page, outside StrictMode's remountable component lifecycle.
  const sdk = createGamePixSdkPort();
  sdk.firstFrameReady();
  app.render(<StrictMode><GamePixEntry port={sdk} /></StrictMode>);
} catch {
  app.render(<main className="yt-shell yt-center" lang="en">
    <h1>{youtubeText("en", "title")}</h1>
    <p role="alert">{youtubeText("en", "loadFailed")}</p>
    <button className="yt-primary" onClick={() => window.location.reload()}>{youtubeText("en", "retry")}</button>
  </main>);
}
