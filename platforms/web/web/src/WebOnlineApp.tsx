import {useEffect, useRef, useState} from "react";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {youtubeText} from "../../../../src/localization/copy/localGameCopy";
import {mountWebSignIn, type WebCredentials} from "./identity";
import {WebHostedGame} from "./hosted/WebHostedGame";
import {webAccountCopy} from "./webAccountCopy";
import type {LifecycleCapability} from "../../../../src/platform/contracts/capabilities";

export function WebOnlineApp({locale, onLocaleReady, onExit, lifecycle, externalInteractionBlocked}: {
  locale: YouTubeLocale; onLocaleReady: (locale: YouTubeLocale) => void; onExit: () => void;
  lifecycle?: LifecycleCapability; externalInteractionBlocked?: boolean;
}) {
  const [credentials, setCredentials] = useState<WebCredentials | null>(null);
  const [purpose, setPurpose] = useState<"signin" | "delete">("signin");
  const [recreate, setRecreate] = useState(false);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const element = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (credentials || !element.current) return;
    let active = true, stop = () => {};
    setError(null);
    void mountWebSignIn(element.current, {recreate, purpose}, () => active, value => {
      if ("deleted" in value) {onExit(); return;}
      setCredentials(value);
    }, failure => {setError(failure instanceof Error ? failure.message : "unavailable");})
      .then(dispose => {if (active) stop = dispose; else dispose();}).catch(() => {if (active) setError("unavailable");});
    return () => {active = false; stop();};
  }, [credentials, purpose, recreate, revision, onExit]);
  // Hosted Premium entitlement is not projected authoritatively; no ad callback is admitted here.
  if (credentials) return <WebHostedGame credentials={credentials} locale={locale} onLocaleReady={onLocaleReady} onExit={onExit}
    lifecycle={lifecycle} externalInteractionBlocked={externalInteractionBlocked} />;
  const copy = webAccountCopy(locale);
  return <main className="yt-shell yt-center web-sign-in"><h1>{copy.online}</h1><p>{copy.separate}</p>
    <div ref={element} />
    {error && <p role="alert">{youtubeText(locale, "operationFailed")}</p>}
    {error === "explicit-recreation-required" && <button type="button" onClick={() => {setRecreate(true); setRevision(value => value + 1);}}>{copy.recreate}</button>}
    {error === "deletion-in-progress" && <button type="button" onClick={() => {setPurpose("delete"); setRevision(value => value + 1);}}>{copy.finishDelete}</button>}
    {error && <button type="button" onClick={() => setRevision(value => value + 1)}>{youtubeText(locale, "retry")}</button>}
    <button type="button" onClick={onExit}>{youtubeText(locale, "back")}</button>
  </main>;
}
