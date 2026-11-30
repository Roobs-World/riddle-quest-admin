import {useEffect, useState} from "react";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {createCrazyGamesSession, type CrazyGamesSession} from "./CrazyGamesSdkPort";
import {crazyGamesAvatar, initializeCrazyGames, type CrazyGamesUser} from "./crazyGamesSdk";

const loginLabels: Record<YouTubeLocale, string> = {
  en: "Log in", es: "Iniciar sesión", pt: "Entrar", fr: "Se connecter", de: "Anmelden",
  ja: "ログイン", ko: "로그인", hi: "लॉग इन करें", ru: "Войти", tr: "Giriş yap",
  ar: "تسجيل الدخول", id: "Masuk", it: "Accedi", nl: "Inloggen", pl: "Zaloguj się", vi: "Đăng nhập",
};
type Startup = {kind: "loading" | "error"} | {
  kind: "ready"; generation: number; session: CrazyGamesSession; user: CrazyGamesUser | null; accountAvailable: boolean;
};

export function CrazyGamesPlatformEntry() {
  const [startup, setStartup] = useState<Startup>({kind: "loading"});
  const [locale, setLocale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const [loginFailed, setLoginFailed] = useState(false);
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
        session = createCrazyGamesSession(api);
        setLoginFailed(false);
        setStartup({kind: "ready", generation, session, user,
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
  const avatar = startup.kind === "ready" ? crazyGamesAvatar(startup.user) : undefined;
  return <div className="crazygames-host" lang={locale} dir={youtubeDirection(locale)}>
    {startup.kind === "ready" && startup.accountAvailable && <header className="crazygames-header">
      <div>{avatar && <img src={avatar} alt="" width="28" height="28" referrerPolicy="no-referrer" />}
        <strong>{startup.user?.username || "CrazyGames"}</strong></div>
      {!startup.user && <button type="button" onClick={() => {
        setLoginFailed(false);
        void startup.session.login().catch(() => setLoginFailed(true));
      }}>{loginLabels[locale]}</button>}
    </header>}
    {loginFailed && <p role="alert">{youtubeText(locale, "operationFailed")}</p>}
    {startup.kind === "ready"
      ? <YouTubePlayableApp key={startup.generation} sdk={startup.session.sdk} onLocaleReady={setLocale}
        onGameplayActivityChange={startup.session.onGameplayActivityChange}
        onProgressCommitted={startup.session.onProgressCommitted}
        onCompletionCommitted={startup.session.onCompletionCommitted} />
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
