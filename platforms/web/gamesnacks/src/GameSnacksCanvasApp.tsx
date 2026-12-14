import {useEffect, useRef, useState} from "react";
import {youtubeContentSource} from "../../../../src/content/browser/bundledContent";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {useYouTubePlayableBoot, type YouTubeRuntime} from "../../../../src/gameplay/local/hooks/useYouTubePlayableBoot";
import {useYouTubeReadySession} from "../../../../src/gameplay/local/hooks/useYouTubeReadySession";
import {canShowLatinShortcut, normalizeLatinShortcutKey} from "../../../../src/gameplay/input/localInput";
import {findYouTubeHintIndex} from "../../../../src/gameplay/local/localSoloGameRules";
import {youtubeText, type YouTubeCopyKey} from "../../../../src/localization/copy/localGameCopy";
import {achievementText} from "../../../../src/localization/copy/achievementCopy";
import {LOCAL_ACHIEVEMENT_DEFINITIONS} from "../../../../src/progression/achievements/localAchievements";
import {createLocalAchievementPlayer, getAchievementProgressViews, orderAchievementDefinitions} from "../../../../src/progression/achievements/achievementPresentation";
import {YOUTUBE_HINT_COST, YOUTUBE_CLASSIC_SKIP_COST, YOUTUBE_CONTINUE_COST} from "../../../../src/progression/economy/localEconomy";
import type {YouTubeLocale, YouTubeResult} from "../../../../src/gameplay/local/types";
import type {GameSnacksSdkPort} from "./GameSnacksSdkPort";
import {CanvasSurface} from "./canvas/CanvasSurface";
import {canvasCopy} from "./canvas/canvasCopy";
import type {CanvasSceneBuilder} from "./canvas/canvasScene";

const presentation = {
  onPausedChange(paused: boolean): void {
    // Provider callbacks stop DOM interaction synchronously, before React paints the pause frame.
    const element = document.querySelector<HTMLElement>(".gs-semantics");
    if (element) element.inert = paused;
  },
};

export function GameSnacksUnavailable() {
  const locale = resolveYouTubeLocale(navigator.language);
  return <CanvasSurface locale={locale} screen="unavailable" build={(scene) => {
    scene.text("title", youtubeText(locale, "title"), true);
    scene.text("unavailable", youtubeText(locale, "loadFailed"));
  }} />;
}

/** Retains the shared load/migration/recovery state machine and paints every state on Canvas. */
export function GameSnacksCanvasApp({sdk}: {sdk: GameSnacksSdkPort}) {
  const boot = useYouTubePlayableBoot(sdk, youtubeContentSource, presentation);
  if (boot.state.kind === "ready") return <ReadyCanvasGame sdk={sdk} runtime={boot.state.runtime} />;
  const state = boot.state;
  const locale: YouTubeLocale = state.kind === "recovery-save-failed" ? state.runtime.locale
    : state.kind === "reset-required" || state.kind === "reset-save-failed" ? state.reset.locale : resolveYouTubeLocale(navigator.language);
  const text = (key: YouTubeCopyKey): string => youtubeText(locale, key);
  return <CanvasSurface locale={locale} screen={`boot-${state.kind}`} paused={boot.platformPaused}
    announcement={boot.platformPaused ? text("paused") : ""} build={(scene) => {
      scene.text("title", text("title"), true);
      if (boot.platformPaused) { scene.text("paused", text("paused")); return; }
      if (state.kind === "loading") { scene.text("loading", text("loading")); return; }
      if (state.kind === "reset-required") {
        scene.text("reset-explanation", text(state.reset.kind === "future-version" ? "futureSave" : "incompatibleSave"));
        if (state.confirming) {
          scene.text("confirm-reset", text("confirmReset"));
          scene.text("confirm-reset-body", text("confirmResetBody"));
          scene.button("reset", text("resetSave"), boot.resetSave);
          scene.button("cancel-reset", text("cancel"), () => boot.setResetConfirmation(false));
        } else scene.button("request-reset", text("resetSave"), () => boot.setResetConfirmation(true));
        return;
      }
      scene.text("boot-error", text(state.kind === "load-failed" ? "loadFailed" : "saveFailed"));
      scene.button("retry-boot", text("retry"), boot.retry, {tone: "primary"});
    }} />;
}

function ReadyCanvasGame({sdk, runtime}: {sdk: GameSnacksSdkPort; runtime: YouTubeRuntime}) {
  const {authority, locale, content} = runtime;
  const {snapshot, today, notice, run} = useYouTubeReadySession(authority, sdk);
  const [screen, setScreen] = useState<"menu" | "progress">("menu");
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [composition, setComposition] = useState("");
  const [dismissing, setDismissing] = useState(false);
  const [completedDismiss, setCompletedDismiss] = useState<YouTubeResult | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const reported = useRef<YouTubeResult | null>(null);
  const pendingDismiss = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const text = (key: YouTubeCopyKey): string => youtubeText(locale, key);
  const copy = canvasCopy(locale);
  const progression = snapshot.save.progression;
  const active = snapshot.save.activeGame;
  const riddle = snapshot.activeRiddle;
  const letters = snapshot.displayLetters;
  const result = snapshot.lastResult;
  const materialAllowed = !snapshot.busy && !snapshot.paused && !snapshot.saveBlocked;
  const editable = Boolean(active && riddle && letters && !active.awaitingContinue && !result && !snapshot.paused && !snapshot.saveBlocked);
  const number = (value: number): string => new Intl.NumberFormat(locale).format(value);
  useEffect(() => {
    if (!editable) setComposition("");
  }, [editable]);
  useEffect(() => {
    if (!result || reported.current === result || !materialAllowed || snapshot.pendingSaveRevision !== null) return;
    reported.current = result;
    try {
      sdk.reportCompletion({kind: result.kind, mode: result.mode, totalWins: progression.totalWins,
        highestClassicLevel: progression.highestClassicLevel, bestDailyStreak: progression.bestDailyStreak});
    } catch { /* A provider reporting failure cannot change the committed game result. */ }
  }, [sdk, result, materialAllowed, snapshot.pendingSaveRevision, progression]);
  useEffect(() => {
    if (!completedDismiss || !materialAllowed || snapshot.pendingSaveRevision !== null) return;
    if (authority.getSnapshot().lastResult === completedDismiss) authority.clearResult();
    pendingDismiss.current = false;
    setCompletedDismiss(null); setDismissing(false);
  }, [authority, completedDismiss, materialAllowed, snapshot.pendingSaveRevision]);
  const dismissResult = async (): Promise<void> => {
    const owner = authority.getSnapshot().lastResult;
    if (!owner || pendingDismiss.current || !materialAllowed || snapshot.pendingSaveRevision !== null) return;
    pendingDismiss.current = true; setDismissing(true);
    try { await sdk.beforeResultDismiss(); }
    catch { /* Optional advertising must not invalidate a saved result. */ }
    finally {
      // A late ad callback may never dismiss another round or mutate an unmounted screen.
      // Host pause may outlive the ad; the effect waits for resume and an acknowledged save.
      if (alive.current) setCompletedDismiss(owner);
    }
  };
  const focus = (): void => input.current?.focus({preventScroll: true});
  const submit = (): void => {
    const current = authority.getSnapshot();
    if (!current.paused && !current.busy && !current.saveBlocked && current.displayLetters?.every(Boolean)) void run(() => authority.submitGuess());
  };
  const badge = (scene: CanvasSceneBuilder, id: string): void => {
    const definition = LOCAL_ACHIEVEMENT_DEFINITIONS.find((item) => item.id === id);
    if (!definition) return;
    scene.text(`badge-${id}`, `${definition.icon} ${achievementText(locale, definition.nameKey ?? "", definition.name)}`);
    scene.text(`badge-description-${id}`, achievementText(locale, definition.descriptionKey ?? "", definition.description), false, 16);
  };
  const route = snapshot.paused ? "paused" : result ? "result" : active && riddle ? `riddle-${active.sessionRevision}` : screen;
  const announcement = snapshot.paused ? text("paused") : snapshot.saveBlocked ? text("saveFailed") : notice ? text(notice)
    : result ? text(result.kind === "win" ? "victory" : result.kind === "skip" ? "skipped" : "loss") : snapshot.busy ? text("saving") : "";
  return <CanvasSurface locale={locale} screen={route} paused={snapshot.paused} announcement={announcement}
    answer={editable ? {ref: input, onText: (value) => authority.insertText(value), onBackspace: () => authority.backspace(), onSubmit: submit, onComposition: setComposition} : undefined}
    build={(scene) => {
      scene.text("brand", text("title"), false, 22);
      scene.text("balance", `${text("coins")}: ${number(progression.coins)} · ${text("level")}: ${number(progression.level)}`, false, 16);
      if (snapshot.paused) { scene.text("paused", text("paused"), true); return; }
      if (snapshot.busy) scene.text("saving", text("saving"));
      if (snapshot.saveBlocked) {
        scene.text("save-error", text("saveFailed"));
        if (!snapshot.busy) scene.button("retry-save", text("retry"), () => { void run(() => authority.retryPendingSave()); });
      }
      if (notice) scene.text("notice", text(notice));
      if (result) {
        scene.text("result", text(result.kind === "win" ? "victory" : result.kind === "skip" ? "skipped" : "loss"), true);
        scene.text("result-attempts", `${text("attempts")}: ${number(result.attempts)}`);
        scene.text("result-coins", `${text("coinsEarned")}: ${number(result.coinsEarned)}`);
        scene.text("result-xp", `${text("xpEarned")}: ${number(result.xpEarned)}`);
        if (result.newlyUnlockedAchievementIds.length) {
          scene.text("new-achievements", text("newAchievements"));
          result.newlyUnlockedAchievementIds.forEach((id) => badge(scene, id));
        }
        if (materialAllowed && !dismissing && snapshot.pendingSaveRevision === null) {
          scene.button("result-continue", text("continueToMenu"), () => { void dismissResult(); }, {tone: "primary"});
        }
        return;
      }
      if (active && riddle && letters) {
        scene.text("mode", `${text(active.mode)} · ${text("riddle")}`, false, 16);
        scene.text("riddle", riddle.text, true, 25);
        scene.text("attempt-count", `${text("attempts")}: ${number(active.attemptsUsed)}`, false, 16);
        active.guesses.forEach((guess, row) => scene.tiles(`guess-${row}`, guess.letters.map((letter, index) => {
          const feedback = guess.feedback[index];
          const tone = feedback === "green" ? "correct" : feedback === "yellow" ? "present" : "absent";
          return {letter, tone, symbol: feedback === "green" ? "✓" : feedback === "yellow" ? "↔" : "×",
            label: `${text("attempts")} ${number(row + 1)}, ${number(index + 1)}: ${letter}. ${copy[tone]}`};
        })));
        scene.tiles("draft", letters.map((letter, index) => ({letter, label: `${text("inputLabel")}: ${number(index + 1)}${letter ? `: ${letter}` : ""}`,
          tone: active.hintRevealedIndices.includes(index) ? "hint" : undefined,
          symbol: active.hintRevealedIndices.includes(index) ? "◆" : undefined, active: snapshot.activeSlotIndex === index,
          action: editable && !active.hintRevealedIndices.includes(index) ? () => { authority.setActiveSlot(index); focus(); } : undefined})));
        if (editable) {
          scene.input(text("inputLabel"), composition);
          if (canShowLatinShortcut(riddle.answer)) scene.keys([...Array.from("QWERTYUIOPASDFGHJKLZXCVBNM", (letter) => ({
            id: `key-${letter}`, label: letter, action: () => { authority.insertText(normalizeLatinShortcutKey(letter)); },
          })), {id: "backspace", label: copy.backspace, display: "⌫", action: () => authority.backspace()}]);
          else scene.button("backspace", copy.backspace, () => { authority.backspace(); focus(); });
        }
        if (active.awaitingContinue) {
          if (materialAllowed && progression.coins >= YOUTUBE_CONTINUE_COST) scene.button("continue-round", `${text("buyContinue")} · ${number(YOUTUBE_CONTINUE_COST)} ${text("coins")}`, () => { void run(() => authority.buyContinue()); }, {tone: "primary"});
          if (materialAllowed) scene.button("finish-round", text("finishRun"), () => { void run(() => authority.finishWithoutContinue()); });
        } else if (materialAllowed) {
          if (letters.every(Boolean)) scene.button("submit", text("submit"), submit, {tone: "primary"});
          if (progression.coins >= YOUTUBE_HINT_COST && findYouTubeHintIndex(letters, active, riddle, locale) >= 0) scene.button("hint", `${text("hint")} · ${number(YOUTUBE_HINT_COST)} ${text("coins")}`, () => { void run(() => authority.requestHint()); });
          if (active.mode === "classic" && progression.coins >= YOUTUBE_CLASSIC_SKIP_COST) scene.button("skip", `${text("skip")} · ${number(YOUTUBE_CLASSIC_SKIP_COST)} ${text("coins")}`, () => { void run(() => authority.skipClassic()); });
        }
        scene.text("clues", copy.clues, false, 18);
        scene.text("clue-correct", `✓ ${copy.correct}`, false, 16);
        scene.text("clue-present", `↔ ${copy.present}`, false, 16);
        scene.text("clue-absent", `× ${copy.absent}`, false, 16);
        return;
      }
      if (screen === "progress") {
        scene.text("progress-title", text("progress"), true);
        if (materialAllowed) scene.button("back", text("back"), () => setScreen("menu"));
        const rank = Math.max(1, [1, 3, 6, 10, 15, 21, 28, 36].filter((threshold) => progression.level >= threshold).length);
        const stats: [YouTubeCopyKey, number][] = [["level", progression.level], ["rank", rank], ["xp", progression.xp], ["coins", progression.coins], ["games", progression.gamesPlayed], ["wins", progression.totalWins], ["streak", progression.currentDailyStreak]];
        stats.forEach(([key, value]) => scene.text(`stat-${key}`, `${text(key)}: ${number(value)}`));
        scene.text("classic-progress", `${text("classicProgress")}: ${number(Math.min(progression.classicIndex, content.classicOrder.length))}/${number(content.classicOrder.length)}`);
        const unlocked = new Set(progression.unlockedAchievementIds);
        const count = LOCAL_ACHIEVEMENT_DEFINITIONS.filter(({id}) => unlocked.has(id)).length;
        if (materialAllowed) scene.button("achievements-toggle", `${text("achievements")}: ${number(count)}/${number(LOCAL_ACHIEVEMENT_DEFINITIONS.length)}`, () => setAchievementsOpen(!achievementsOpen), {expanded: achievementsOpen});
        if (achievementsOpen) {
          const player = createLocalAchievementPlayer(progression);
          orderAchievementDefinitions(LOCAL_ACHIEVEMENT_DEFINITIONS, player, progression.unlockedAchievementIds).forEach((definition) => {
            badge(scene, definition.id);
            const earned = unlocked.has(definition.id);
            getAchievementProgressViews(definition, player, earned).forEach((requirement, index) => {
              const label = `${requirement.labelKey ? `${achievementText(locale, requirement.labelKey)}: ` : ""}${requirement.text}`;
              scene.meter(`achievement-${definition.id}-${index}`, label, requirement.ratio);
            });
            if (earned) scene.text(`earned-${definition.id}`, `✓ ${achievementText(locale, "Achievements.UNLOCKED_LABEL")}`, false, 16);
          });
        }
        if (materialAllowed) scene.button("reduced-motion", `${snapshot.save.preferences.reducedMotion ? "✓ " : ""}${text("reducedMotion")}`, () => { void run(() => authority.setReducedMotion(!snapshot.save.preferences.reducedMotion)); }, {checked: snapshot.save.preferences.reducedMotion});
        return;
      }
      scene.text("choose-mode", text("chooseMode"), true);
      if (snapshot.recoveryNotice) {
        scene.text("recovered", text("recovered"));
        scene.button("dismiss-recovery", text("dismiss"), () => authority.dismissRecoveryNotice());
      }
      if (!snapshot.save.preferences.guidanceComplete) {
        scene.text("guidance", `${text("chooseMode")}: ${text("classic")} · ${text("daily")}`);
        if (materialAllowed) scene.button("dismiss-guidance", text("dismiss"), () => { void run(() => authority.completeGuidance()); });
      }
      if (progression.classicIndex >= content.classicOrder.length) scene.text("classic-complete", text("classicComplete"));
      else if (materialAllowed) scene.button("start-classic", `${text("classic")} · ${number(progression.classicIndex + 1)}/${number(content.classicOrder.length)}`, () => { void run(() => authority.start("classic")); }, {tone: "primary"});
      if (progression.lastDailyCompletedDate && progression.lastDailyCompletedDate >= today) scene.text("daily-complete", text("dailyComplete"));
      else if (materialAllowed) scene.button("start-daily", `${text("daily")} · ${today}`, () => { void run(() => authority.start("daily")); });
      if (materialAllowed) scene.button("progress", text("progress"), () => setScreen("progress"));
    }} />;
}
