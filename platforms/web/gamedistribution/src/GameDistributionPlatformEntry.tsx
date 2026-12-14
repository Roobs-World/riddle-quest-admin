import {useEffect, useState} from "react";
import {SdkLocalFullGame} from "../../../../src/app/components/SdkLocalFullGame";
import {parseYouTubeSave} from "../../../../src/gameplay/persistence/localSave";
import {resolveYouTubeLocale, youtubeContentVersion} from "../../../../src/content/browser/bundledContent";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import {createGameDistributionSession} from "./GameDistributionSdkPort";

type Startup = {kind: "loading"} | {kind: "error"} |
  {kind: "ready"; session: ReturnType<typeof createGameDistributionSession>};

export function GameDistributionPlatformEntry() {
  const [startup, setStartup] = useState<Startup>({kind: "loading"});
  const locale = resolveYouTubeLocale(navigator.language);
  useEffect(() => {
    let active = true;
    try {
      const session = createGameDistributionSession();
      void session.sdk.loadData().then(raw => {
        const parsed = parseYouTubeSave(raw, youtubeContentVersion);
        if (parsed.kind !== "empty" && parsed.kind !== "valid") throw new Error("gamedistribution-save-unreadable");
        if (active) setStartup({kind: "ready", session});
      }).catch(() => {
        session.retire();
        if (active) setStartup({kind: "error"});
      });
      return () => { active = false; session.retire(); };
    } catch {
      setStartup({kind: "error"});
      return undefined;
    }
  }, []);
  if (startup.kind !== "ready") return <main className="yt-shell yt-center" lang={locale} dir={youtubeDirection(locale)} aria-busy={startup.kind === "loading"}>
    <h1>{youtubeText(locale, "title")}</h1>
    <p role={startup.kind === "error" ? "alert" : "status"}>{youtubeText(locale, startup.kind === "error" ? "loadFailed" : "loading")}</p>
    {startup.kind === "error" && <button type="button" className="yt-primary" onClick={() => window.location.reload()}>{youtubeText(locale, "retry")}</button>}
  </main>;
  return <div className="sdk-full"><SdkLocalFullGame sdk={startup.session.sdk} onBeforeResultDismiss={startup.session.onNaturalBreak} /></div>;
}
