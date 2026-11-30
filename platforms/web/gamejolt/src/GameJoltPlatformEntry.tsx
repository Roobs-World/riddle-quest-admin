import {lazy, Suspense, useMemo, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {gameJoltBackendConfiguration} from "./gameJoltBackendConfiguration";
import {createGameJoltGuestSdk} from "./guestSdk";
import type {GameJoltProof} from "./nativeClient";
import {gameJoltCopy} from "./copy";
const Hosted = lazy(() => import("./hosted/GameJoltHostedGame").then(module => ({default: module.GameJoltHostedGame})));

export function GameJoltPlatformEntry() {
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const [proof, setProof] = useState<GameJoltProof>();
  const [login, setLogin] = useState(false);
  const guest = useMemo(createGameJoltGuestSdk, []);
  const copy = gameJoltCopy[locale];
  const configured = gameJoltBackendConfiguration() !== null;
  return <div lang={locale} dir={youtubeDirection(locale)}>
    {!proof && <header className="gj-header"><strong>Game Jolt · Riddle Quest</strong>
      {configured && <button type="button" onClick={() => setLogin(value => !value)}>{copy.login}</button>}
    </header>}
    {login && !proof && <form className="gj-login" onSubmit={event => {
      event.preventDefault(); const form = event.currentTarget; const data = new FormData(form);
      setProof({username: String(data.get("username")), gameToken: String(data.get("gameToken")), recreate: data.get("recreate") === "on"});
      form.reset(); setLogin(false);
    }}>
      <p>{copy.tokenHelp}</p>
      <label>{copy.username}<input name="username" required maxLength={100} pattern="[A-Za-z0-9_\-]+" autoComplete="off" /></label>
      <label>Game Token<input name="gameToken" type="password" required maxLength={256} autoComplete="off" /></label>
      <label><input type="checkbox" name="recreate" />{copy.recreate}</label>
      <p>{copy.recreateHelp}</p><button type="submit">{copy.login}</button>
    </form>}
    {proof ? <Suspense fallback={<p role="status">{youtubeText(locale, "loading")}</p>}>
      <Hosted proof={proof} locale={locale} onLocaleReady={setLocale} onExit={() => setProof(undefined)} />
    </Suspense> : <><p className="gj-notice">{copy.guest}</p><YouTubePlayableApp sdk={guest} onLocaleReady={setLocale} /></>}
  </div>;
}
