import {useState, useSyncExternalStore} from "react";
import {SdkLocalFullGame} from "../../../../src/app/components/SdkLocalFullGame";
import {useLocale} from "../../../../src/localization/browser/i18n";
import {resolveYouTubeLocale} from "../../../../src/content/browser/bundledContent";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import {zoomCopy} from "./ZoomCopy";
import type {ZoomRuntime} from "./zoomSdk";

export function ZoomGame({runtime}: {runtime: ZoomRuntime}) {
  const state = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot);
  const locale = resolveYouTubeLocale(useLocale());
  const copy = zoomCopy(locale);
  const [sharing, setSharing] = useState(false);
  const [shareFailed, setShareFailed] = useState(false);
  const share = () => {
    if (sharing) return;
    setSharing(true); setShareFailed(false);
    void runtime.share().catch(() => setShareFailed(true)).finally(() => setSharing(false));
  };
  if (state.failed) return <ZoomStartup failure="runtime" />;
  return <div className="zoom-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="zoom-header"><p>{copy.saveNotice}</p>
      {state.canShare && <button type="button" disabled={sharing} onClick={share}>{copy.share}</button>}
    </header>
    {shareFailed && <p role="alert">{youtubeText(locale, "operationFailed")}</p>}
    <div className="zoom-game" inert={state.paused}>
      <SdkLocalFullGame sdk={runtime.sdk} />
    </div>
    {state.paused && <div className="zoom-pause" role="status">{youtubeText(locale, "paused")}</div>}
  </div>;
}
export function ZoomStartup({failure}: {failure?: "sdk" | "save" | "runtime"}) {
  const failed = Boolean(failure);
  const locale = resolveYouTubeLocale(navigator.language);
  return <main className="zoom-startup" lang={locale} dir={youtubeDirection(locale)} aria-busy={!failed}>
    <h1>{youtubeText(locale, "title")}</h1>
    <p role={failed ? "alert" : "status"}>{failure === "sdk" ? zoomCopy(locale).launch : youtubeText(locale, failure === "save" ? "loadFailed" : failure === "runtime" ? "operationFailed" : "loading")}</p>
    {failed && <button type="button" onClick={() => window.location.reload()}>{youtubeText(locale, "retry")}</button>}
  </main>;
}
