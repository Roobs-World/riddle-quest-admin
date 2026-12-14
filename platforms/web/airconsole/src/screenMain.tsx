import {createRoot} from "react-dom/client";
import {Screen} from "./Screen";
import {createScreenRuntime} from "./airconsoleScreen";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import "../../../../src/gameplay/styles/local-game.css";
import "./airconsole.css";
const container = document.getElementById("root");
if (!container) throw new Error("airconsole-root-missing");
const root = createRoot(container);
try {
  const runtime = createScreenRuntime();
  root.render(<Screen runtime={runtime} />);
  if (import.meta.hot) import.meta.hot.dispose(() => {root.unmount(); runtime.dispose();});
} catch {
  const locale = resolveYouTubeLocale(navigator.language);
  root.render(<main className="ac-wait"><h1>{youtubeText(locale, "title")}</h1><p role="alert">{youtubeText(locale, "operationFailed")}</p><button onClick={() => location.reload()}>{youtubeText(locale, "retry")}</button></main>);
}
