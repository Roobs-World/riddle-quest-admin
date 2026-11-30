import {useEffect, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createKongregateSession, type KongregateSession} from "./KongregateSdkPort";
import {initializeKongregate, readKongregateIdentity, subscribeKongregateIdentity} from "./kongregateSdk";
import {kongregateCopy} from "./KongregateCopy";

type Startup = {kind: "loading"} | {kind: "error"} | {kind: "ready"; session: KongregateSession};

/** Owns the real host connection and replaces local sessions when the Kongregate account changes. */
export function KongregatePlatformEntry() {
  const [startup, setStartup] = useState<Startup>({kind: "loading"});
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const [loginFailed, setLoginFailed] = useState(false);
  const copy = kongregateCopy(locale);

  useEffect(() => {
    let active = true;
    let session: KongregateSession | undefined;
    let unsubscribe = () => {};
    void initializeKongregate().then(api => {
      if (!active) return;
      const update = (identity: ReturnType<typeof readKongregateIdentity> | null) => {
        if (!active) return;
        if (identity && session?.identity.id === identity.id && session.identity.username === identity.username) return;
        session?.retire();
        session = undefined;
        setLoginFailed(false);
        if (!identity) {
          setStartup({kind: "error"});
          return;
        }
        session = createKongregateSession(api, identity);
        setStartup({kind: "ready", session});
      };
      unsubscribe = subscribeKongregateIdentity(update);
      update(readKongregateIdentity(api));
    }).catch(() => {
      if (active) setStartup({kind: "error"});
    });
    return () => {
      active = false;
      unsubscribe();
      session?.retire();
    };
  }, []);

  return <div className="kongregate-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="kongregate-header">
      <div>
        <strong>Kongregate{startup.kind === "ready" && !startup.session.identity.guest
          ? ` · ${startup.session.identity.username}` : ""}</strong>
        <small>{copy.localSave}</small>
      </div>
      <div className="kongregate-host-actions">
        {startup.kind === "ready" && startup.session.identity.guest && <button type="button" onClick={() => {
          try { startup.session.login(); setLoginFailed(false); } catch { setLoginFailed(true); }
        }}>{copy.login}</button>}
        <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
      </div>
    </header>
    {loginFailed && <p className="kongregate-notice" role="alert">{youtubeText(locale, "operationFailed")}</p>}
    <div className="kongregate-game">
      {startup.kind === "ready"
        ? <YouTubePlayableApp key={startup.session.instanceKey} sdk={startup.session.sdk}
          onLocaleReady={setLocale} onProgressReady={startup.session.onProgressReady}
          onCompletionCommitted={startup.session.onCompletionCommitted} />
        : <main className="yt-shell yt-center" aria-busy={startup.kind === "loading"}>
          <h1>{youtubeText(locale, "title")}</h1>
          <p role={startup.kind === "error" ? "alert" : "status"}>{youtubeText(locale,
            startup.kind === "loading" ? "loading" : "operationFailed")}</p>
          {startup.kind === "error" && <button type="button" className="yt-primary" onClick={() => window.location.reload()}>
            {youtubeText(locale, "retry")}
          </button>}
        </main>}
    </div>
  </div>;
}
