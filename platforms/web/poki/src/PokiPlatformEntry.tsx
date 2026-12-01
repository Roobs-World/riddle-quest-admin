import {useEffect, useRef, useState, useSyncExternalStore} from "react";
import {SdkLocalFullGame} from "../../../../src/app/components/SdkLocalFullGame";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import type {YouTubeLocale} from "../../../../src/platform/contracts/localGamePolicy";
import {pokiCopy} from "./PokiCopy";
import {utcDay} from "../../../../src/progression/economy/localEconomy";
import type {PokiSession} from "./PokiSession";

export function PokiPlatformEntry({session}: {session: PokiSession}) {
  const [locale] = useState<YouTubeLocale>(() => resolveYouTubeLocale(navigator.language));
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const [error, setError] = useState(false);
  const [share, setShare] = useState<string | null>(null);
  const copy = pokiCopy(locale);
  const blocked = state.adPending || state.authPending;
  const resumeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!state.userPaused) return;
    const previous = document.activeElement;
    return () => { if (previous instanceof HTMLElement && previous.isConnected) previous.focus(); };
  }, [state.userPaused]);
  useEffect(() => { if (state.userPaused && !blocked) resumeButton.current?.focus(); }, [state.userPaused, blocked]);
  return <div className="poki-host" lang={locale} dir={youtubeDirection(locale)}>
    <header className="poki-header" inert={blocked || state.userPaused}>
      <div className="poki-profile">{state.user?.avatarUrl && <img src={state.user.avatarUrl} width="28" height="28" alt="" />}
        {state.user && <span>{state.user.username}</span>}</div>
      {!state.gameplayActive && <div className="poki-share">
        {state.accountsAvailable && !state.user && <button type="button" disabled={blocked}
          onClick={() => { setError(false); void session.login().catch(() => setError(true)); }}>{copy.login}</button>}
        {session.canShare && <button type="button" disabled={blocked} onClick={() => {
          setError(false); void session.shareDaily(utcDay(new Date())).then(value => { setShare(value); if (!value) setError(true); }).catch(() => setError(true));
        }}>{copy.share}</button>}
        {share && <label>{copy.copy}<input readOnly value={share} onFocus={event => event.currentTarget.select()} /></label>}
      </div>}
      {state.gameplayActive && <button type="button" aria-label={youtubeText(locale, state.userPaused ? "resume" : "paused")}
        onClick={() => { if (state.userPaused) void session.resume(); else session.pause(); }}>
        {state.userPaused ? youtubeText(locale, "resume") : "Ⅱ"}
      </button>}
    </header>
    {state.memoryOnly && <p className="poki-notice" role="status">{copy.memory}</p>}
    {error && <p className="poki-notice" role="alert">{youtubeText(locale, "operationFailed")}</p>}
    <div className="poki-game" inert={blocked || state.userPaused}>
      <SdkLocalFullGame sdk={session.sdk}
        onGameplayActivityChange={session.onGameplayActivityChange}
        onCompletionCommitted={session.onCompletionCommitted}
        onBeforeResultDismiss={session.beforeStartRound} />
    </div>
    {state.userPaused && !blocked && <section className="poki-pause" role="dialog" aria-modal="true" aria-label={youtubeText(locale, "paused")}>
      <h2>{youtubeText(locale, "paused")}</h2><button ref={resumeButton} type="button" onKeyDown={event => { if (event.key === "Tab") event.preventDefault(); }} onClick={() => void session.resume()}>{youtubeText(locale, "resume")}</button>
    </section>}
    {blocked && <div className="poki-overlay" role="status" aria-live="polite">{youtubeText(locale, "loading")}</div>}
  </div>;
}
