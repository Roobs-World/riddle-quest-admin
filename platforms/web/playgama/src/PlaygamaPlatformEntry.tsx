import {useEffect, useRef, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {initializePlaygama, type PlaygamaBridge} from "./playgamaSdk";
import {readPlaygamaConfig} from "./playgamaConfig";
import {createPlaygamaSession, type PlaygamaSession} from "./PlaygamaSdkPort";
import {playgamaCopy} from "./PlaygamaCopy";

type Startup = {kind: "loading"} | {kind: "error"} |
  {kind: "ready"; session: PlaygamaSession; bridge: PlaygamaBridge; revision: number};

/** Authorization is offered only in the idle settings screen after save completion. */
export function PlaygamaPlatformEntry() {
  const [startup, setStartup] = useState<Startup>({kind: "loading"});
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const [loginFailed, setLoginFailed] = useState(false);
  const lifetime = useRef({active: true, revision: 0, session: null as PlaygamaSession | null});
  const copy = playgamaCopy(locale);
  const start = (bridge: PlaygamaBridge) => {
    if (!lifetime.current.active) return;
    const session = createPlaygamaSession(bridge, () => {
      lifetime.current.session?.retire(); lifetime.current.session = null;
      if (lifetime.current.active) setStartup({kind: "error"});
    });
    lifetime.current.session = session;
    setStartup({kind: "ready", session, bridge, revision: ++lifetime.current.revision});
  };
  useEffect(() => {
    lifetime.current.active = true;
    try {
      void initializePlaygama(readPlaygamaConfig()).then(bridge => {
        if (!lifetime.current.active) return;
        setLocale(resolveYouTubeLocale(bridge.platform.language)); start(bridge);
      }).catch(() => { if (lifetime.current.active) setStartup({kind: "error"}); });
    } catch { setStartup({kind: "error"}); }
    return () => { lifetime.current.active = false; lifetime.current.revision++; lifetime.current.session?.retire(); };
  }, []);
  const login = (bridge: PlaygamaBridge) => {
    const attempt = ++lifetime.current.revision;
    lifetime.current.session?.retire(); lifetime.current.session = null;
    setStartup({kind: "loading"}); setLoginFailed(false);
    let authorization: Promise<unknown>;
    // Bridge flushes the old player's journal and opens authorization in this player gesture.
    try { authorization = bridge.player.authorize(); }
    catch { authorization = Promise.reject(new Error("playgama-authorization-unavailable")); }
    const timeout = window.setTimeout(() => {
      if (lifetime.current.active && attempt === lifetime.current.revision) {
        lifetime.current.revision++; setStartup({kind: "error"});
      }
    }, 30_000);
    void authorization.catch(() => { if (lifetime.current.active) setLoginFailed(true); }).then(() => {
      if (lifetime.current.active && attempt === lifetime.current.revision) start(bridge);
    }).catch(() => { if (lifetime.current.active) setStartup({kind: "error"}); }).finally(() => clearTimeout(timeout));
  };
  const bridge = startup.kind === "ready" ? startup.bridge : null;
  return <div className="playgama-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="playgama-header">
      <div><strong>Playgama{startup.kind === "ready" && !startup.session.identity.guest && startup.session.identity.name
        ? ` · ${startup.session.identity.name}` : ""}</strong><small>{copy.saveNotice}</small></div>
      {bridge?.platform.isExternalLinksAllowed && <div className="playgama-host-actions">
        <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
      </div>}
    </header>
    {loginFailed && <p className="playgama-notice" role="alert">{youtubeText(locale, "operationFailed")}</p>}
    <div className="playgama-game">
      {startup.kind === "ready" ? <YouTubePlayableApp key={`${startup.session.identity.key}:${startup.revision}`} sdk={startup.session.sdk} onLocaleReady={setLocale}
        onCompletionCommitted={startup.session.onCompletionCommitted}
        onNaturalBreak={startup.session.onNaturalBreak} onGameplayStateChange={startup.session.onGameplayStateChange}
        renderSettings={startup.session.identity.guest && startup.bridge.player.isAuthorizationSupported ? ({disabled}) =>
          <button type="button" disabled={disabled} onClick={() => login(startup.bridge)}>{copy.login}</button> : undefined} />
        : <main className="yt-shell yt-center" aria-busy={startup.kind === "loading"}>
          <h1>{youtubeText(locale, "title")}</h1>
          <p role={startup.kind === "error" ? "alert" : "status"}>{youtubeText(locale, startup.kind === "error" ? "operationFailed" : "loading")}</p>
          {startup.kind === "error" && <button type="button" className="yt-primary" onClick={() => window.location.reload()}>{youtubeText(locale, "retry")}</button>}
        </main>}
    </div>
  </div>;
}
