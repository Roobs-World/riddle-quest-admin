import {useEffect, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createNewgroundsConnection, type ConnectionView, type NewgroundsConnection} from "./NewgroundsConnection";
import {createNewgroundsGameSession, type NewgroundsGameSession} from "./NewgroundsSdkPort";
import {readNewgroundsConfig} from "./newgroundsConfig";
import {newgroundsCopy} from "./NewgroundsCopy";

type Host = {connection: NewgroundsConnection; view: ConnectionView; game: NewgroundsGameSession};

export function NewgroundsPlatformEntry() {
  const [host, setHost] = useState<Host | null>(null);
  const [configFailed, setConfigFailed] = useState(false);
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const copy = newgroundsCopy(locale);
  useEffect(() => {
    try {
      const config = readNewgroundsConfig();
      const connection = createNewgroundsConnection(config);
      let game = createNewgroundsGameSession(connection, connection.view().scope, config);
      const changed = () => {
        const view = connection.view();
        if (game.scope !== view.scope) {
          game.retire();
          game = createNewgroundsGameSession(connection, view.scope, config);
        }
        setHost({connection, view, game});
      };
      const unsubscribe = connection.subscribe(changed);
      changed(); connection.start();
      return () => { unsubscribe(); game.retire(); connection.dispose(); };
    } catch { setConfigFailed(true); return undefined; }
  }, []);
  return <div className="newgrounds-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="newgrounds-header">
      <div>
        <strong>Newgrounds{host?.view.scope.user ? ` · ${host.view.scope.user.name}` : ""}</strong>
        <small>{host?.view.scope.user ? copy.cloudSave : copy.localSave}</small>
      </div>
      <div className="newgrounds-host-actions">
        {host?.view.loginPending ? <button type="button" onClick={host.connection.logout}>{youtubeText(locale, "cancel")}</button>
          : host?.view.scope.user ? <button type="button" onClick={host.connection.logout}>{copy.logout}</button>
          : host?.view.loginAvailable ? <button type="button" onClick={() => host.connection.login()}>{copy.login}</button>
          : host?.view.failed ? <button type="button" onClick={host.connection.retry}>{youtubeText(locale, "retry")}</button> : null}
        <a href="https://roobsworld.com/privacy" target="_blank" rel="noopener noreferrer">{copy.privacy}</a>
      </div>
    </header>
    {host?.view.failed && <p className="newgrounds-notice" role="alert">{youtubeText(locale, "operationFailed")}</p>}
    {host?.view.loginPending && <p className="newgrounds-notice" role="status">{youtubeText(locale, "loading")}</p>}
    <div className="newgrounds-game">
      {host ? <YouTubePlayableApp key={host.game.scope.revision} sdk={host.game.sdk}
        onLocaleReady={setLocale} onCompletionCommitted={host.game.onCompletionCommitted} />
        : <main className="yt-shell yt-center" aria-busy={!configFailed}><h1>{youtubeText(locale, "title")}</h1>
          <p role={configFailed ? "alert" : "status"}>{youtubeText(locale, configFailed ? "operationFailed" : "loading")}</p>
        </main>}
    </div>
  </div>;
}
