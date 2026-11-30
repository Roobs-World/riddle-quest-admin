import {lazy, Suspense, useEffect, useState, useSyncExternalStore} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createCrazyGamesSession, type CrazyGamesSession} from "./CrazyGamesSdkPort";
import {crazyGamesAvatar, initializeCrazyGames, type CrazyGamesApi, type CrazyGamesUser} from "./crazyGamesSdk";
import {crazyGamesCopy} from "./crazyGamesCopy";
import {CrazyGamesMenu} from "./CrazyGamesMenu";
const HostedGame = lazy(() => import("./hosted/CrazyGamesHostedGame").then(module => ({default: module.CrazyGamesHostedGame})));

type Startup = {kind: "loading" | "error"} | {
  kind: "ready"; generation: number; api: CrazyGamesApi; session: CrazyGamesSession; user: CrazyGamesUser | null; accountAvailable: boolean;
};

function ReadyGame({startup, locale, onLocaleReady}: {
  startup: Extract<Startup, {kind: "ready"}>; locale: YouTubeLocale; onLocaleReady: (locale: YouTubeLocale) => void;
}) {
  const {session, user, accountAvailable} = startup;
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const [loginFailed, setLoginFailed] = useState(false);
  const avatar = crazyGamesAvatar(user);
  const copy = crazyGamesCopy[locale];
  return <>
    {accountAvailable && <header className="crazygames-header">
      <div>{avatar && <img src={avatar} alt="" width="28" height="28" referrerPolicy="no-referrer" />}
        <strong>{user?.username || "CrazyGames"}</strong></div>
      {!user && <button type="button" disabled={state.paused} onClick={() => {
        setLoginFailed(false);
        void session.login().catch(() => setLoginFailed(true));
      }}>{copy.login}</button>}
    </header>}
    {loginFailed && <p role="alert" className="crazygames-notice">{youtubeText(locale, "operationFailed")}</p>}
    {state.adStatus && <p role="status" className="crazygames-notice">{state.adStatus === "blocked" ? copy.adBlocked : copy.adUnavailable}</p>}
    {user ? <Suspense fallback={<main className="yt-shell yt-center" aria-busy="true"><p role="status">{youtubeText(locale, "loading")}</p></main>}>
      <HostedGame api={startup.api} session={session} user={user} locale={locale} onLocaleReady={onLocaleReady} />
    </Suspense> : <YouTubePlayableApp sdk={session.sdk} onLocaleReady={onLocaleReady}
      onGameplayActivityChange={session.onGameplayActivityChange}
      onProgressCommitted={session.onProgressCommitted}
      onCompletionCommitted={session.onCompletionCommitted}
      onBeforeResultDismiss={session.onBeforeResultDismiss}
      rewardedHint={state.rewardedAvailable ? {label: copy.rewardedHint, request: session.requestRewardedHint} : undefined}
      renderMenuFooter={({locale: menuLocale, disabled}) => <CrazyGamesMenu session={session} locale={menuLocale}
        disabled={disabled || state.paused} showBanner={state.bannerAvailable} />} />}
  </>;
}

export function CrazyGamesPlatformEntry() {
  const [startup, setStartup] = useState<Startup>({kind: "loading"});
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  useEffect(() => {
    let active = true;
    let generation = 0;
    let session: CrazyGamesSession | undefined;
    let unsubscribe = () => {};
    void initializeCrazyGames().then(async api => {
      if (!active) return;
      const update = (user: CrazyGamesUser | null) => {
        if (!active) return;
        // Invalidate the old authority synchronously, before React commits the next account view.
        session?.retire();
        generation += 1;
        session = createCrazyGamesSession(api, Boolean(user));
        setStartup({kind: "ready", generation, api, session, user,
          accountAvailable: api.user.isUserAccountAvailable && !api.game.isOfflineMode});
      };
      if (!api.user.isUserAccountAvailable) { update(null); return; }
      api.user.addAuthListener(update);
      unsubscribe = () => api.user.removeAuthListener(update);
      const observedGeneration = generation;
      try {
        const user = await api.user.getUser();
        if (active && generation === observedGeneration) update(user);
      } catch {
        if (active && generation === observedGeneration) { session?.retire(); setStartup({kind: "error"}); }
      }
    }).catch(() => { if (active) { session?.retire(); setStartup({kind: "error"}); } });
    return () => { active = false; unsubscribe(); session?.retire(); };
  }, []);
  return <div className="crazygames-host" lang={locale} dir={youtubeDirection(locale)}>
    {startup.kind === "ready"
      ? <ReadyGame key={startup.generation} startup={startup} locale={locale} onLocaleReady={setLocale} />
      : <main className="yt-shell yt-center" aria-busy={startup.kind === "loading"}>
        <h1>{youtubeText(locale, "title")}</h1>
        <p role={startup.kind === "error" ? "alert" : "status"}>{youtubeText(locale,
          startup.kind === "loading" ? "loading" : "operationFailed")}</p>
        {startup.kind === "error" && <button type="button" className="yt-primary" onClick={() => window.location.reload()}>
          {youtubeText(locale, "retry")}
        </button>}
      </main>}
  </div>;
}
