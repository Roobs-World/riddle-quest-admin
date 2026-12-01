import {useEffect, useState} from "react";
import {SdkLocalFullGame} from "../../../../src/app/components/SdkLocalFullGame";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import {createGameMonetizeSession} from "./GameMonetizeSdkPort";

type Startup = {kind: "loading"} | {kind: "error"} |
  {kind: "ready"; session: ReturnType<typeof createGameMonetizeSession>};

export function GameMonetizePlatformEntry() {
  const [startup, setStartup] = useState<Startup>({kind: "loading"});
  useEffect(() => {
    try {
      const session = createGameMonetizeSession();
      setStartup({kind: "ready", session});
      return () => session.retire();
    } catch {
      setStartup({kind: "error"});
      return undefined;
    }
  }, []);
  if (startup.kind !== "ready") return <main className="yt-shell yt-center" aria-busy={startup.kind === "loading"}>
    <h1>{youtubeText("en", "title")}</h1>
    <p role={startup.kind === "error" ? "alert" : "status"}>{youtubeText("en", startup.kind === "error" ? "loadFailed" : "loading")}</p>
  </main>;
  return <div className="sdk-full"><SdkLocalFullGame sdk={startup.session.sdk} onBeforeResultDismiss={startup.session.onNaturalBreak} /></div>;
}
