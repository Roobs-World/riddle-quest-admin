import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import "../../../../src/gameplay/styles/local-game.css";
import {createGamePixSdkPort} from "./GamePixSdkPort";

const root = document.getElementById("root");
if (!root) throw new Error("gamepix-root-missing");
const app = createRoot(root);
try {
  // One adapter per page, outside StrictMode's remountable component lifecycle.
  const sdk = createGamePixSdkPort();
  app.render(<StrictMode><YouTubePlayableApp sdk={sdk}
    onCompletionCommitted={sdk.reportCompletion} onGameplayActivityChange={sdk.onGameplayActivityChange}
    beforeResultDismiss={sdk.beforeResultDismiss} /></StrictMode>);
} catch {
  app.render(<main className="yt-shell yt-center" lang="en">
    <h1>{youtubeText("en", "title")}</h1>
    <p role="alert">{youtubeText("en", "loadFailed")}</p>
    <button className="yt-primary" onClick={() => window.location.reload()}>{youtubeText("en", "retry")}</button>
  </main>);
}
