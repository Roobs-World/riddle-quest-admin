import {LocalAchievementCollection} from "../../../progression/components/LocalAchievementCollection";
import {useEffect, useRef, useState, type ReactNode} from "react";
import {YOUTUBE_CLASSIC_SKIP_COST, YOUTUBE_CONTINUE_COST, YOUTUBE_HINT_COST} from "../../../progression/economy/localEconomy";
import {youtubeDirection, youtubeText, type YouTubeCopyKey} from "../../../localization/copy/localGameCopy";
import {canShowLatinShortcut, normalizeLatinShortcutKey} from "../../input/localInput";
import type {YouTubeLocale, YouTubeSdkPort, YouTubeResult, YouTubeProgress} from "../../../platform/contracts/localGamePolicy";
import {YouTubeNativeAnswerInput} from "./LocalAnswerInput";
import {AchievementIcon, SaveBanner, StatusHeader} from "./LocalGameViews";
import {useYouTubePlayableBoot, type YouTubeRuntime} from "../../hooks/browser/useLocalGameBoot";
import {useYouTubeReadySession} from "../../hooks/browser/useLocalReadySession";
/** Fixed Latin shortcut letters do not need splitting again for each answer or save projection. */
const LATIN_SHORTCUT_KEYS = "QWERTYUIOPASDFGHJKLZXCVBNM".split("");
/** A saved round's non-sensitive progress, suitable for optional host statistics. */
export type LocalGameCompletion = Readonly<{
  kind: YouTubeResult["kind"];
  totalWins: YouTubeProgress["totalWins"];
  highestClassicLevel: YouTubeProgress["highestClassicLevel"];
  bestDailyStreak: YouTubeProgress["bestDailyStreak"];
  newlyUnlockedAchievementIds?: readonly string[];
}>;
/** Non-sensitive host progress and support context, projected only from committed state. */
export type LocalGameProgress = Readonly<{
  classicCompleted: number;
  classicTotal: number;
  mode: "classic" | "daily" | null;
  locale: YouTubeLocale;
}>;
/** Optional host presentation remains outside the local game's platform policy. */
export type LocalGameAppProps = {
  /** Local storage and lifecycle adapter. */
  sdk: YouTubeSdkPort;
  /** A host may add its own settings without exposing provider code to this view. */
  renderSettings?: (context: {locale: YouTubeLocale; disabled: boolean}) => ReactNode;
  /** Reports the resolved content language to an optional host. */
  onLocaleReady?: (locale: YouTubeLocale) => void;
  /** Reports playable round boundaries; host adapters handle their own focus and modal events. */
  onGameplayActivityChange?: (playing: boolean) => void;
  /** Reports saved progression on initial load and subsequent committed changes. */
  onProgressCommitted?: (progress: LocalGameProgress) => void;
  /** Reports a newly completed round only after its exact save has succeeded. */
  onCompletionCommitted?: (completion: LocalGameCompletion) => void;
  onBeforeResultDismiss?: () => Promise<void>;
  rewardedHint?: Readonly<{label: string; request: () => Promise<boolean>}>;
  beforeStartRound?: () => Promise<void>;
  renderMenuFooter?: (context: {locale: YouTubeLocale; disabled: boolean; dailyComplete: boolean; startDaily: () => void; day: string}) => ReactNode;
};
/** Provides you tube playable app behavior. */
export function YouTubePlayableApp({
  sdk,
  renderSettings,
  onLocaleReady,
  onCompletionCommitted,
  onGameplayActivityChange,
  onProgressCommitted,
  onBeforeResultDismiss,
  rewardedHint,
  beforeStartRound,
  renderMenuFooter,
}: LocalGameAppProps) {
  /** Provides the complete YouTube boot controller. */
  const {state: boot, platformPaused, retry, setResetConfirmation, resetSave} = useYouTubePlayableBoot(sdk);

  if (boot.kind === "loading") {
    return (
      <main className="yt-shell yt-loading" data-youtube-playable-root aria-busy="true" inert={platformPaused}>
        <div className="yt-loader" aria-hidden="true" />
        <p>{youtubeText("en", "loading")}</p>
      </main>
    );
  }
  if (boot.kind === "load-failed") {
    return (
      <main className="yt-shell yt-center" data-youtube-playable-root lang="en" inert={platformPaused}>
        <h1>{youtubeText("en", "title")}</h1>
        <p role="alert">{youtubeText("en", "loadFailed")}</p>
        <button className="yt-primary" onClick={retry}>
          {youtubeText("en", "retry")}
        </button>
      </main>
    );
  }
  if (boot.kind === "pre-locale-save-failed") {
    return (
      <main className="yt-shell yt-center" data-youtube-playable-root lang="en" inert={platformPaused}>
        <h1>{youtubeText("en", "title")}</h1>
        <p role="alert">{youtubeText("en", "saveFailed")}</p>
        <button className="yt-primary" onClick={retry}>
          {youtubeText("en", "retry")}
        </button>
      </main>
    );
  }
  if (boot.kind === "recovery-save-failed") {
    /** Provides {locale} behavior. */
    const {locale} = boot.runtime;
    return (
      <main
        className="yt-shell yt-center"
        data-youtube-playable-root
        lang={locale}
        dir={youtubeDirection(locale)}
        inert={platformPaused}
      >
        <h1>{youtubeText(locale, "title")}</h1>
        <p role="alert">{youtubeText(locale, "saveFailed")}</p>
        <button className="yt-primary" onClick={retry}>
          {youtubeText(locale, "retry")}
        </button>
      </main>
    );
  }
  if (boot.kind === "reset-save-failed") {
    /** Provides {locale} behavior. */
    const {locale} = boot.reset;
    return (
      <main
        className="yt-shell yt-center"
        data-youtube-playable-root
        lang={locale}
        dir={youtubeDirection(locale)}
        inert={platformPaused}
      >
        <h1>{youtubeText(locale, "title")}</h1>
        <p role="alert">{youtubeText(locale, "saveFailed")}</p>
        <button className="yt-primary" onClick={retry}>
          {youtubeText(locale, "retry")}
        </button>
      </main>
    );
  }
  if (boot.kind === "reset-required") {
    /** Provides {locale} behavior. */
    const {locale} = boot.reset;
    return (
      <main
        className="yt-shell yt-center"
        data-youtube-playable-root
        lang={locale}
        dir={youtubeDirection(locale)}
        inert={platformPaused}
      >
        <h1>{youtubeText(locale, boot.confirming ? "confirmReset" : "title")}</h1>
        <p role="alert">
          {youtubeText(
            locale,
            boot.confirming
              ? "confirmResetBody"
              : boot.reset.kind === "future-version"
                ? "futureSave"
                : "incompatibleSave",
          )}
        </p>
        {boot.confirming ? (
          <div className="yt-actions">
            <button className="yt-danger" onClick={resetSave}>
              {youtubeText(locale, "resetSave")}
            </button>
            <button onClick={() => setResetConfirmation(false)}>{youtubeText(locale, "cancel")}</button>
          </div>
        ) : (
          <button className="yt-danger" onClick={() => setResetConfirmation(true)}>
            {youtubeText(locale, "resetSave")}
          </button>
        )}
      </main>
    );
  }
  return <ReadyYouTubeApp runtime={boot.runtime} sdk={sdk} renderSettings={renderSettings}
    onLocaleReady={onLocaleReady} onCompletionCommitted={onCompletionCommitted}
    onBeforeResultDismiss={onBeforeResultDismiss} beforeStartRound={beforeStartRound} rewardedHint={rewardedHint} renderMenuFooter={renderMenuFooter}
    onGameplayActivityChange={onGameplayActivityChange} onProgressCommitted={onProgressCommitted} />;
}
/** Provides ready you tube app behavior. */
function ReadyYouTubeApp({
  runtime,
  sdk,
  renderSettings,
  onLocaleReady,
  onCompletionCommitted,
  onGameplayActivityChange,
  onProgressCommitted,
  onBeforeResultDismiss,
  rewardedHint,
  beforeStartRound,
  renderMenuFooter,
}: LocalGameAppProps & {
  /** Stores runtime. */
  runtime: YouTubeRuntime;
}) {
  /** Provides {locale, content, authority} behavior. */
  const {locale, content, authority} = runtime;
  /** Provides [screen, set screen] behavior. */
  const [screen, setScreen] = useState<"menu" | "progress" | "settings">("menu");
  /** Provides input ref behavior. */
  const inputRef = useRef<HTMLInputElement>(null);
  const startPending = useRef(false);
  const [starting, setStarting] = useState(false);
  /** Ready-session lifecycle and authority projection. */
  const {snapshot, today, notice, run} = useYouTubeReadySession(authority, sdk, inputRef);
  /** Provides text behavior. */
  const text = (key: YouTubeCopyKey): string => youtubeText(locale, key);
  /** Provides active behavior. */
  const active = snapshot.save.activeGame;
  /** Provides riddle behavior. */
  const riddle = snapshot.activeRiddle;
  /** Provides display letters behavior. */
  const displayLetters = snapshot.displayLetters;
  /** Provides progression behavior. */
  const progression = snapshot.save.progression;
  const gameplayActive = Boolean(active && riddle && displayLetters && !active.awaitingContinue &&
    !snapshot.lastResult && !snapshot.saveBlocked);
  useEffect(() => { onGameplayActivityChange?.(gameplayActive); }, [gameplayActive, onGameplayActivityChange]);
  useEffect(() => () => { onGameplayActivityChange?.(false); }, [onGameplayActivityChange]);
  useEffect(() => {
    if (snapshot.busy || snapshot.saveBlocked || snapshot.pendingSaveRevision !== null) return;
    onProgressCommitted?.({classicCompleted: progression.classicIndex, classicTotal: content.classicOrder.length,
      mode: active?.mode ?? null, locale});
  }, [snapshot.busy, snapshot.saveBlocked, snapshot.pendingSaveRevision, progression.classicIndex,
    content.classicOrder.length, active?.mode, locale, onProgressCommitted]);
  const reportedResult = useRef<YouTubeResult | null>(null);
  useEffect(() => {
    const result = snapshot.lastResult;
    if (!result || result === reportedResult.current || snapshot.busy || snapshot.paused ||
      snapshot.saveBlocked || snapshot.pendingSaveRevision !== null) return;
    reportedResult.current = result;
    try {
      onCompletionCommitted?.({kind: result.kind, totalWins: progression.totalWins,
        highestClassicLevel: progression.highestClassicLevel, bestDailyStreak: progression.bestDailyStreak,
        newlyUnlockedAchievementIds: result.newlyUnlockedAchievementIds});
    } catch { /* Optional host statistics cannot roll back an already saved round. */ }
  }, [snapshot, progression, onCompletionCommitted]);
  useEffect(() => {onLocaleReady?.(locale);}, [locale, onLocaleReady]);
  /** Provides material disabled behavior. */
  const materialDisabled = starting || snapshot.busy || snapshot.paused || snapshot.saveBlocked;
  const startRound = (mode: "classic" | "daily"): void => {
    if (startPending.current || materialDisabled) return;
    startPending.current = true;
    setStarting(true);
    void run(async () => {
      await beforeStartRound?.();
      await authority.start(mode);
    }).finally(() => { startPending.current = false; setStarting(false); });
  };
  /** Ephemeral drafts remain editable while the previous result saves. */
  const inputDisabled = snapshot.paused || snapshot.saveBlocked;
  /** Each committed edit uses the latest authority draft rather than the last rendered projection. */
  const applyText = (value: string): void => authority.insertText(value);
  /** Consecutive native deletions share the same authority-owned cursor and draft. */
  const backspace = (): void => authority.backspace();
  /** A user-invoked editing action returns physical typing to the native editor immediately. */
  const focusAnswerInput = (): void => inputRef.current?.focus();

  if (snapshot.lastResult) {
    /** Provides result behavior. */
    const result = snapshot.lastResult;
    return (
      <main
        className="yt-shell yt-center"
        data-youtube-playable-root
        lang={locale}
        dir={youtubeDirection(locale)}
        inert={snapshot.paused}
      >
        <StatusHeader snapshot={snapshot} locale={locale} />
        {snapshot.saveBlocked && <SaveBanner text={text} retry={() => run(() => authority.retryPendingSave())} />}
        <section className="yt-panel yt-result" aria-live="polite">
          <div className="yt-result-icon" aria-hidden="true">
            {result.kind === "win" ? "✨" : result.kind === "skip" ? "⏭" : "🌙"}
          </div>
          <h1>{text(result.kind === "win" ? "victory" : result.kind === "skip" ? "skipped" : "loss")}</h1>
          <dl className="yt-result-stats">
            <div>
              <dt>{text("attempts")}</dt>
              <dd>{result.attempts}</dd>
            </div>
            <div>
              <dt>{text("coinsEarned")}</dt>
              <dd>{result.coinsEarned}</dd>
            </div>
            <div>
              <dt>{text("xpEarned")}</dt>
              <dd>{result.xpEarned}</dd>
            </div>
          </dl>
          {result.newlyUnlockedAchievementIds.length > 0 && (
            <div>
              <h2>{text("newAchievements")}</h2>
              <div className="yt-achievement-icons" role="group" aria-label={text("newAchievements")}>
                {result.newlyUnlockedAchievementIds.map((id) => (
                  <AchievementIcon key={id} id={id} locale={locale} />
                ))}
              </div>
            </div>
          )}
          {notice && <p className="yt-notice" role="alert">{text(notice)}</p>}
          <button className="yt-primary" disabled={materialDisabled} onClick={() => {
            if (onBeforeResultDismiss) void run(() => authority.clearResultAfter(onBeforeResultDismiss));
            else authority.clearResult();
          }}>
            {text("continueToMenu")}
          </button>
        </section>
      </main>
    );
  }

  if (active && riddle && displayLetters) {
    /** Provides latin shortcut behavior. */
    const latinShortcut = canShowLatinShortcut(riddle.answer);
    return (
      <main
        className="yt-shell"
        data-youtube-playable-root
        lang={locale}
        dir={youtubeDirection(locale)}
        inert={snapshot.paused}
      >
        <StatusHeader snapshot={snapshot} locale={locale} />
        {snapshot.saveBlocked && <SaveBanner text={text} retry={() => run(() => authority.retryPendingSave())} />}
        {notice && (
          <p className="yt-notice" role="alert">
            {text(notice)}
          </p>
        )}
        <section className="yt-puzzle" aria-busy={snapshot.busy}>
          <p className="yt-eyebrow">
            {text(active.mode === "classic" ? "classic" : "daily")} · {text("riddle")}
          </p>
          <h1>{riddle.text}</h1>
          <div className="yt-guesses" role="group" aria-label={text("attempts")}>
            {active.guesses.map((guess, row) => (
              <div className="yt-guess-row" key={row}>
                {guess.letters.map((letter, index) => (
                  <span className={`yt-tile ${guess.feedback[index]}`} key={index}>
                    {letter}
                  </span>
                ))}
              </div>
            ))}
            <div className="yt-guess-row current">
              {displayLetters.map((letter, index) => (
                <button
                  className={`yt-tile ${snapshot.activeSlotIndex === index ? "active" : ""} ${active.hintRevealedIndices.includes(index) ? "hinted" : ""}`}
                  aria-label={`${text("inputLabel")}: ${index + 1}${letter ? `: ${letter}` : ""}`}
                  disabled={inputDisabled || active.awaitingContinue || active.hintRevealedIndices.includes(index)}
                  onClick={() => {
                    authority.setActiveSlot(index);
                    focusAnswerInput();
                  }}
                  key={index}
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>
          <YouTubeNativeAnswerInput
            ref={inputRef}
            disabled={inputDisabled || active.awaitingContinue}
            locale={locale}
            label={text("inputLabel")}
            onText={applyText}
            onBackspace={backspace}
            onSubmit={() => {
              if (!materialDisabled) void run(() => authority.submitGuess());
            }}
          />
          {latinShortcut && (
            <div className="yt-keyboard" aria-hidden="true">
              {LATIN_SHORTCUT_KEYS.map((letter) => (
                <button
                  tabIndex={-1}
                  disabled={inputDisabled || active.awaitingContinue}
                  onClick={() => {
                    applyText(normalizeLatinShortcutKey(letter));
                    focusAnswerInput();
                  }}
                  key={letter}
                >
                  {letter}
                </button>
              ))}
              <button tabIndex={-1} disabled={inputDisabled || active.awaitingContinue} onClick={() => {
                backspace();
                focusAnswerInput();
              }}>
                ⌫
              </button>
            </div>
          )}
          {active.awaitingContinue ? (
            <div className="yt-continue-panel">
              <button
                className="yt-primary"
                disabled={materialDisabled || progression.coins < YOUTUBE_CONTINUE_COST}
                onClick={() => {
                  void run(() => authority.buyContinue());
                }}
              >
                {text("buyContinue")} · {YOUTUBE_CONTINUE_COST} {text("coins")}
              </button>
              <button
                disabled={materialDisabled}
                onClick={() => {
                  void run(() => authority.finishWithoutContinue());
                }}
              >
                {text("finishRun")}
              </button>
            </div>
          ) : (
            <div className="yt-actions">
              <button
                className="yt-primary"
                disabled={materialDisabled || displayLetters.some((letter) => !letter)}
                onClick={() => {
                  focusAnswerInput();
                  void run(() => authority.submitGuess());
                }}
              >
                {text("submit")}
              </button>
              <button
                disabled={materialDisabled || progression.coins < YOUTUBE_HINT_COST}
                onClick={() => {
                  focusAnswerInput();
                  void run(() => authority.requestHint());
                }}
              >
                {text("hint")} · {YOUTUBE_HINT_COST}
              </button>
              {rewardedHint && <button className="yt-rewarded-hint" disabled={materialDisabled} onClick={() => {
                void run(() => authority.requestRewardedHint(rewardedHint.request));
              }}>{rewardedHint.label}</button>}
              {active.mode === "classic" && (
                <button
                  disabled={materialDisabled || progression.coins < YOUTUBE_CLASSIC_SKIP_COST}
                  onClick={() => {
                    void run(() => authority.skipClassic());
                  }}
                >
                  {text("skip")} · {YOUTUBE_CLASSIC_SKIP_COST}
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    );
  }

  if (screen === "settings" && renderSettings) {
    return (
      <main
        className="yt-shell"
        data-youtube-playable-root
        lang={locale}
        dir={youtubeDirection(locale)}
        inert={snapshot.paused}
      >
        <StatusHeader snapshot={snapshot} locale={locale} />
        {snapshot.saveBlocked && <SaveBanner text={text} retry={() => run(() => authority.retryPendingSave())} />}
        <section className="yt-panel yt-settings">
          <button className="yt-back" disabled={materialDisabled} onClick={() => setScreen("menu")}>
            ← {text("back")}
          </button>
          <h1>{text("settings")}</h1>
          {renderSettings({locale, disabled: materialDisabled})}
        </section>
      </main>
    );
  }

  if (screen === "progress") {
    /** Provides rank behavior. */
    const rank = Math.max(
      1,
      [1, 3, 6, 10, 15, 21, 28, 36].filter((threshold) => progression.level >= threshold).length,
    );
    return (
      <main
        className="yt-shell"
        data-youtube-playable-root
        lang={locale}
        dir={youtubeDirection(locale)}
        inert={snapshot.paused}
      >
        <StatusHeader snapshot={snapshot} locale={locale} />
        {snapshot.saveBlocked && <SaveBanner text={text} retry={() => run(() => authority.retryPendingSave())} />}
        <section className="yt-panel">
          <button className="yt-back" disabled={materialDisabled} onClick={() => setScreen("menu")}>
            ← {text("back")}
          </button>
          <h1>{text("progress")}</h1>
          <dl className="yt-progress-grid">
            <div>
              <dt>{text("level")}</dt>
              <dd>{progression.level}</dd>
            </div>
            <div>
              <dt>{text("rank")}</dt>
              <dd>{rank}</dd>
            </div>
            <div>
              <dt>{text("xp")}</dt>
              <dd>{progression.xp}</dd>
            </div>
            <div>
              <dt>{text("coins")}</dt>
              <dd>{progression.coins}</dd>
            </div>
            <div>
              <dt>{text("games")}</dt>
              <dd>{progression.gamesPlayed}</dd>
            </div>
            <div>
              <dt>{text("wins")}</dt>
              <dd>{progression.totalWins}</dd>
            </div>
            <div>
              <dt>{text("streak")}</dt>
              <dd>{progression.currentDailyStreak}</dd>
            </div>
            <div>
              <dt>{text("classicProgress")}</dt>
              <dd>
                {Math.min(progression.classicIndex, content.classicOrder.length)}/{content.classicOrder.length}
              </dd>
            </div>
          </dl>
          <LocalAchievementCollection locale={locale} progress={progression} />
          <fieldset className="yt-preferences" disabled={materialDisabled}>
            <legend>{text("progress")}</legend>
            <label>
              <input
                type="checkbox"
                checked={snapshot.save.preferences.reducedMotion}
                onChange={(event) => {
                  void run(() => authority.setReducedMotion(event.currentTarget.checked));
                }}
              />
              {text("reducedMotion")}
            </label>
          </fieldset>
        </section>
      </main>
    );
  }
  /** Provides classic complete behavior. */
  const classicComplete = progression.classicIndex >= content.classicOrder.length;
  /** Provides daily complete behavior. */
  const dailyComplete = Boolean(progression.lastDailyCompletedDate && progression.lastDailyCompletedDate >= today);
  return (
    <main
      className="yt-shell"
      data-youtube-playable-root
      lang={locale}
      dir={youtubeDirection(locale)}
      inert={snapshot.paused}
    >
      <StatusHeader snapshot={snapshot} locale={locale} />
      {snapshot.saveBlocked && <SaveBanner text={text} retry={() => run(() => authority.retryPendingSave())} />}
      {snapshot.recoveryNotice && (
        <div className="yt-banner" role="status">
          <span>{text("recovered")}</span>
          <button onClick={() => authority.dismissRecoveryNotice()}>{text("dismiss")}</button>
        </div>
      )}
      {!snapshot.save.preferences.guidanceComplete && (
        <div className="yt-banner" role="status">
          <span>
            {text("chooseMode")}: {text("classic")} · {text("daily")}
          </span>
          <button
            disabled={materialDisabled}
            onClick={() => {
              void run(() => authority.completeGuidance());
            }}
          >
            {text("dismiss")}
          </button>
        </div>
      )}
      {notice && (
        <p className="yt-notice" role="alert">
          {text(notice)}
        </p>
      )}
      <section className="yt-menu">
        <div>
          <p className="yt-eyebrow">{text("title")}</p>
          <h1>{text("chooseMode")}</h1>
        </div>
        <div className="yt-mode-grid">
          <button
            className="yt-mode-card"
            disabled={materialDisabled || classicComplete}
            onClick={() => {
              startRound("classic");
            }}
          >
            <span aria-hidden="true">🪐</span>
            <strong>{text("classic")}</strong>
            <small>
              {classicComplete
                ? text("classicComplete")
                : `${progression.classicIndex + 1}/${content.classicOrder.length}`}
            </small>
          </button>
          <button
            className="yt-mode-card"
            disabled={materialDisabled || dailyComplete}
            onClick={() => {
              startRound("daily");
            }}
          >
            <span aria-hidden="true">☀️</span>
            <strong>{text("daily")}</strong>
            <small>{dailyComplete ? text("dailyComplete") : today}</small>
          </button>
        </div>
        <button className="yt-progress-button" disabled={materialDisabled} onClick={() => setScreen("progress")}>
          {text("progress")}
        </button>
        {renderSettings && <button className="yt-progress-button" disabled={materialDisabled} onClick={() => setScreen("settings")}>
          {text("settings")}
        </button>}
      </section>
      {renderMenuFooter?.({locale, disabled: materialDisabled, dailyComplete, startDaily: () => startRound("daily"), day: today})}
    </main>
  );
}
