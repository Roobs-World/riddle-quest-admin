import {countCoinRewardAchievements} from "../../progression/achievements/achievementRewards";
import {findNewYouTubeAchievements} from "../../progression/achievements/localAchievements";
import {
  YOUTUBE_ACHIEVEMENT_COINS,
  YOUTUBE_CLASSIC_SKIP_COST,
  YOUTUBE_CONTINUE_COST,
  YOUTUBE_HINT_COST,
  utcDay,
} from "../../progression/economy/localEconomy";
import {splitGraphemes} from "../../gameplay/input/graphemes";
import {
  activeYouTubeGameMatchesContent,
  completeYouTubeGame,
  findYouTubeHintIndex,
  getYouTubeDailyRiddleId,
  scoreYouTubeGuess,
} from "../../gameplay/local/localSoloGameRules";
import {createEmptyYouTubeSave, parseYouTubeSave, serializeYouTubeSave} from "../../gameplay/persistence/localSave";
import type {
  YouTubeActiveGame,
  YouTubeContent,
  YouTubeGameMode,
  YouTubeLocale,
  YouTubeResult,
  YouTubeRiddle,
  YouTubeSaveV1,
} from "../../gameplay/local/types";
import type {BridgeProfile, BridgeRiddle, BridgeUser} from "../../platform/bridge/messages";
import type {AuthSnapshot, CompletionResult, HostServices, WebGameMode} from "../../platform/contracts/hostServices";

/** Browser-local persistence shared with the simple local game (same save format and key per target). */
export type LocalSaveStore = {
  /** Returns the serialized save, or an empty string when none exists. */
  load(): Promise<string>;
  /** Persists the serialized save. */
  save(value: string): Promise<void>;
};

/** Options for the offline host services that back the full game UI without a backend. */
export type LocalHostServicesOptions = {
  /** Loads one locale's bundled content, including answers. */
  loadContent(locale: YouTubeLocale): Promise<YouTubeContent>;
  /** Content version used when creating or validating the save. */
  contentVersion: string;
  /** Resolves an arbitrary language tag to a bundled locale. */
  resolveLocale(tag: string): YouTubeLocale;
  /** Shared local save. */
  store: LocalSaveStore;
  /** Display name for the local player. */
  playerName?: string;
  /** Clock override for deterministic checks. */
  now?: () => Date;
  /** Reports a finished round only after its save has been written (host statistics and lifecycle events). */
  onCompletionCommitted?: (completion: LocalCompletionCommitted) => void;
};

/** A saved round's non-sensitive progress, suitable for optional host statistics. */
export type LocalCompletionCommitted = Readonly<{
  kind: YouTubeResult["kind"];
  mode: YouTubeGameMode;
  /** Achievements first unlocked by this round. */
  unlockedAchievementIds: readonly string[];
  totalWins: number;
  highestClassicLevel: number;
  bestDailyStreak: number;
}>;

/** Stable identity for the device-local player; never sent to a server. */
export const LOCAL_PLAYER_ID = "local-player";

/** Errors carry a code that the full UI already recognises where one exists. */
const failure = (message: string, code?: string) => Object.assign(new Error(message), code ? {code} : {});

/** Multiplayer, purchases and moderation need an account and a server. */
const unavailable = async (): Promise<never> => {
  throw failure("Multiplayer needs an online account.", "multiplayer-unavailable");
};

/** Converts the server mode name to the local engine's mode name. */
const toLocalMode = (mode: WebGameMode): YouTubeGameMode => (mode === "challenge" ? "daily" : "classic");

/** Session tokens satisfy the bridge length contract while staying local. */
const sessionTokenFor = (game: YouTubeActiveGame) =>
  `local-session-${String(game.sessionRevision).padStart(6, "0")}-${game.mode}`;

/**
 * Offline HostServices for the full game UI.
 *
 * Classic and Daily use the bundled riddles and the same local rules, economy and achievements as the simple game,
 * and read/write the same save, so a player's coins and progress carry across both presentations. Multiplayer and
 * purchases report unavailable because they require an online account.
 */
export function createLocalHostServices(options: LocalHostServicesOptions): HostServices {
  const now = options.now ?? (() => new Date());
  const contentByLocale = new Map<YouTubeLocale, Promise<YouTubeContent>>();
  const subscribers = new Set<(snapshot: AuthSnapshot) => void>();
  let saveState: YouTubeSaveV1 | null = null;
  let pendingRead: Promise<YouTubeSaveV1> | null = null;
  let locale: YouTubeLocale = options.resolveLocale(typeof navigator === "undefined" ? "en" : navigator.language);
  let username = options.playerName ?? "Player";
  let avatarUrl: string | undefined;
  /** Settled results awaiting the UI's completeGame call, keyed by riddle id. */
  const settled = new Map<string, CompletionResult>();
  /** Serialises every mutation so rapid input cannot interleave writes. */
  let queue: Promise<unknown> = Promise.resolve();

  const content = (target: YouTubeLocale) => {
    let pending = contentByLocale.get(target);
    if (!pending) {
      pending = options.loadContent(target);
      contentByLocale.set(target, pending);
    }
    return pending;
  };

  const readSave = async (): Promise<YouTubeSaveV1> => {
    if (saveState) return saveState;
    if (!pendingRead) {
      pendingRead = options.store.load().then(raw => {
        const parsed = parseYouTubeSave(raw, options.contentVersion);
        if (parsed.kind !== "empty" && parsed.kind !== "valid") throw new Error("local-save-unreadable");
        saveState = parsed.save;
        return saveState;
      }).finally(() => { pendingRead = null; });
    }
    return pendingRead;
  };

  const writeSave = async (next: YouTubeSaveV1) => {
    next.revision += 1;
    await options.store.save(serializeYouTubeSave(next));
    saveState = next;
    emit();
  };

  const mutate = <T>(operation: (save: YouTubeSaveV1) => Promise<T>): Promise<T> => {
    const run = queue.then(async () => operation(await readSave()));
    queue = run.catch(() => undefined);
    return run;
  };

  const user = (): BridgeUser => ({uid: LOCAL_PLAYER_ID, displayName: username, email: undefined, photoURL: avatarUrl, isAnonymous: true});

  const profile = (save: YouTubeSaveV1): BridgeProfile => {
    const progress = save.progression;
    const wins = progress.totalWins;
    return {
      username,
      ...(avatarUrl ? {avatarUrl} : {}),
      coins: progress.coins,
      level: Math.max(1, progress.level),
      xp: progress.xp,
      winStreak: progress.currentDailyStreak,
      bestStreak: progress.bestDailyStreak,
      gamesPlayed: progress.gamesPlayed,
      wins,
      totalWins: wins,
      challengeWins: progress.challengeWins,
      dailyPuzzlesCompleted: progress.dailyPuzzlesCompleted,
      achievements: [...progress.unlockedAchievementIds],
      classicIndex: progress.classicIndex + 1,
      highestLevelClassic: progress.highestClassicLevel,
      totalWordsGuessed: progress.totalGuesses,
      totalGuessesInWins: progress.totalGuessesInWins,
      totalHintsUsed: progress.totalHintsUsed,
      winRate: progress.gamesPlayed > 0 ? Number(((wins / progress.gamesPlayed) * 100).toFixed(2)) : 0,
      averageGuesses: wins > 0 ? Number((progress.totalGuessesInWins / wins).toFixed(2)) : 0,
      totalScore: progress.xp,
      multiplayerGamesPlayed: 0,
      multiplayerWins: 0,
    };
  };

  const snapshot = (): AuthSnapshot => (saveState ? {user: user(), profile: profile(saveState)} : {user: user(), profile: null});

  function emit() {
    const value = snapshot();
    subscribers.forEach((listener) => listener(value));
  }

  const riddleFor = (riddles: YouTubeContent, game: YouTubeActiveGame): YouTubeRiddle => {
    const riddle = riddles.riddles.get(game.riddleId);
    if (!riddle) throw failure("Riddle not found.");
    return riddle;
  };

  const toBridgeRiddle = (riddles: YouTubeContent, game: YouTubeActiveGame, save: YouTubeSaveV1): BridgeRiddle => {
    const riddle = riddleFor(riddles, game);
    const answer = splitGraphemes(riddle.answer.normalize("NFC"), riddles.locale);
    return {
      riddleId: riddle.canonicalId,
      text: riddle.text,
      answerLength: answer.length,
      sessionToken: sessionTokenFor(game),
      gameMode: game.mode === "daily" ? "challenge" : "classic",
      index: game.mode === "classic" ? save.progression.classicIndex + 1 : 0,
      revealedHints: game.hintRevealedIndices.map((index) => ({index, letter: answer[index]!.toLocaleUpperCase(riddles.locale)})),
      acceptedGuesses: game.guesses.map((guess, index) => ({
        attempt: index + 1,
        feedback: guess.letters.map((letter, position) => ({letter, status: guess.feedback[position] ?? "red"})),
      })),
      attemptsUsed: game.attemptsUsed,
      hasUsedContinue: game.hasUsedContinue,
      awaitingContinue: game.awaitingContinue,
    };
  };

  const completionFrom = (result: YouTubeResult, save: YouTubeSaveV1, priorLevel: number): CompletionResult => ({
    attempts: result.attempts,
    isCorrect: result.kind === "win",
    coinsEarned: result.coinsEarned,
    newlyUnlockedAchievementIds: [...result.newlyUnlockedAchievementIds],
    newXp: save.progression.xp,
    newLevel: save.progression.level,
    leveledUp: save.progression.level > priorLevel,
    newWinStreak: save.progression.currentDailyStreak,
    rewardBreakdown: {newBalance: save.progression.coins, totalAwarded: result.coinsEarned},
  });

  const committed = (result: YouTubeResult, mode: YouTubeGameMode, save: YouTubeSaveV1) => {
    try {
      options.onCompletionCommitted?.({
        kind: result.kind,
        mode,
        unlockedAchievementIds: result.newlyUnlockedAchievementIds,
        totalWins: save.progression.totalWins,
        highestClassicLevel: save.progression.highestClassicLevel,
        bestDailyStreak: save.progression.bestDailyStreak,
      });
    } catch { /* Host statistics never affect the saved result. */ }
  };

  const requireActive = (save: YouTubeSaveV1, riddleId: string): YouTubeActiveGame => {
    const game = save.activeGame;
    if (!game || game.riddleId !== riddleId) throw failure("This riddle is no longer active.", "session-mismatch");
    return game;
  };

  return {
    products: [],
    auth: {
      subscribe(listener) {
        subscribers.add(listener);
        listener(snapshot());
        void readSave().then(() => listener(snapshot())).catch(() => undefined);
        return () => subscribers.delete(listener);
      },
    },
    preloadInitialRiddles(tag) {
      void content(options.resolveLocale(tag)).catch(() => undefined);
    },
    loadRiddle({gameMode, locale: tag}) {
      locale = options.resolveLocale(tag);
      return mutate(async (save) => {
        const riddles = await content(locale);
        const mode = toLocalMode(gameMode);
        const today = utcDay(now());
        const existing = save.activeGame;
        if (existing && existing.mode === mode && activeYouTubeGameMatchesContent(existing, riddles.riddles.get(existing.riddleId), riddles, save)
          && (mode === "classic" || existing.dailyDate === today)) {
          return toBridgeRiddle(riddles, existing, save);
        }
        if (mode === "daily" && save.progression.lastDailyCompletedDate && save.progression.lastDailyCompletedDate >= today) {
          throw failure("Today's daily challenge is already complete.", "daily-completed");
        }
        const riddleId = mode === "classic"
          ? riddles.classicOrder[save.progression.classicIndex]
          : getYouTubeDailyRiddleId(riddles, today);
        const riddle = riddleId ? riddles.riddles.get(riddleId) : undefined;
        if (!riddle) throw mode === "daily" ? failure("No daily challenge available at the moment.", "daily-unavailable") : failure("You have solved every Classic riddle.", "classic-complete");
        const next: YouTubeSaveV1 = structuredClone(save);
        next.activeGame = {
          sessionRevision: next.revision + 1,
          mode,
          riddleId: riddle.canonicalId,
          contentFingerprint: riddle.contentFingerprint,
          ...(mode === "daily" ? {dailyDate: today} : {}),
          hintRevealedIndices: [],
          guesses: [],
          attemptsUsed: 0,
          hasUsedContinue: false,
          awaitingContinue: false,
        };
        await writeSave(next);
        return toBridgeRiddle(riddles, next.activeGame!, next);
      });
    },
    async loadProfile() {
      return profile(await readSave());
    },
    submitGuess({riddleId, guess}) {
      return mutate(async (save) => {
        const riddles = await content(locale);
        const game = requireActive(save, riddleId);
        if (game.awaitingContinue) throw failure("Choose whether to continue before submitting another guess.");
        const riddle = riddleFor(riddles, game);
        const letters = splitGraphemes(guess.normalize("NFC").toLocaleLowerCase(riddles.locale), riddles.locale);
        const statuses = scoreYouTubeGuess(letters, riddle.answer, riddles.locale);
        const isCorrect = statuses.every((status) => status === "green");
        const next: YouTubeSaveV1 = structuredClone(save);
        const active = next.activeGame!;
        const attempts = active.attemptsUsed + 1;
        active.guesses.push({letters, feedback: statuses});
        active.attemptsUsed = attempts;
        next.progression.totalGuesses += 1;
        const maximum = active.hasUsedContinue ? 6 : 5;
        const priorLevel = next.progression.level;
        let gameOver = false;
        let canContinue = false;
        let finished: YouTubeResult | null = null;
        const mode = active.mode;
        if (isCorrect) {
          finished = completeYouTubeGame(next, active.mode, true, attempts, active.dailyDate, riddle.difficultyBand);
          gameOver = true;
        } else if (attempts >= maximum) {
          if (active.hasUsedContinue) {
            finished = completeYouTubeGame(next, active.mode, false, attempts, active.dailyDate);
            gameOver = true;
          } else {
            active.awaitingContinue = true;
            canContinue = true;
          }
        }
        await writeSave(next);
        if (finished) {
          settled.set(riddleId, completionFrom(finished, next, priorLevel));
          committed(finished, mode, next);
        }
        return {
          feedback: letters.map((letter, index) => ({letter, status: statuses[index] ?? "red"})),
          attempts,
          isCorrect,
          gameOver,
          ...(canContinue ? {canContinue: true} : {}),
        };
      });
    },
    completeGame({riddleId}) {
      return mutate(async (save) => {
        const prior = settled.get(riddleId);
        if (prior) {
          settled.delete(riddleId);
          return prior;
        }
        // A declined continue finishes the game here; an already-settled game was cleared from the save.
        const game = save.activeGame;
        if (game && game.riddleId === riddleId && game.awaitingContinue) {
          const next: YouTubeSaveV1 = structuredClone(save);
          const active = next.activeGame!;
          const priorLevel = next.progression.level;
          const mode = active.mode;
          const result = completeYouTubeGame(next, active.mode, false, active.attemptsUsed, active.dailyDate);
          await writeSave(next);
          committed(result, mode, next);
          return completionFrom(result, next, priorLevel);
        }
        throw failure("No completed game to settle.", "session-mismatch");
      });
    },
    requestHint({riddleId, currentAttempt}) {
      return mutate(async (save) => {
        const riddles = await content(locale);
        const game = requireActive(save, riddleId);
        if (save.progression.coins < YOUTUBE_HINT_COST) throw failure("Not enough coins.", "coins-insufficient");
        const riddle = riddleFor(riddles, game);
        const draft = currentAttempt.map((letter) => (letter ?? "").toLocaleLowerCase(riddles.locale));
        const index = findYouTubeHintIndex(draft, game, riddle, riddles.locale);
        if (index < 0) return null;
        const next: YouTubeSaveV1 = structuredClone(save);
        const active = next.activeGame!;
        active.hintRevealedIndices = [...active.hintRevealedIndices, index].sort((left, right) => left - right);
        next.progression.coins -= YOUTUBE_HINT_COST;
        next.progression.totalHintsUsed += 1;
        const unlocked = findNewYouTubeAchievements(next.progression, {mode: active.mode, isCorrect: false, attempts: active.attemptsUsed, gameOver: false});
        next.progression.unlockedAchievementIds.push(...unlocked);
        next.progression.coins += countCoinRewardAchievements(unlocked) * YOUTUBE_ACHIEVEMENT_COINS;
        await writeSave(next);
        const answer = splitGraphemes(riddle.answer.normalize("NFC"), riddles.locale);
        return {
          revealedLetter: answer[index]!.toLocaleUpperCase(riddles.locale),
          index,
          coinsCost: YOUTUBE_HINT_COST,
          newCoins: next.progression.coins,
          newlyUnlockedAchievementIds: unlocked,
        };
      });
    },
    spendCoins({riddleId}) {
      return mutate(async (save) => {
        const game = requireActive(save, riddleId);
        if (!game.awaitingContinue || game.hasUsedContinue) throw failure("Continue is not available.", "continue-unavailable");
        if (save.progression.coins < YOUTUBE_CONTINUE_COST) throw failure("Not enough coins.", "coins-insufficient");
        const next: YouTubeSaveV1 = structuredClone(save);
        next.progression.coins -= YOUTUBE_CONTINUE_COST;
        next.activeGame!.hasUsedContinue = true;
        next.activeGame!.awaitingContinue = false;
        await writeSave(next);
        return {newCoins: next.progression.coins};
      });
    },
    skipRiddle({riddleId, gameMode}) {
      return mutate(async (save) => {
        if (gameMode === "challenge") throw failure("Daily riddles cannot be skipped.", "daily-skip-unavailable");
        requireActive(save, riddleId);
        if (save.progression.coins < YOUTUBE_CLASSIC_SKIP_COST) throw failure("Not enough coins.", "coins-insufficient");
        const next: YouTubeSaveV1 = structuredClone(save);
        next.progression.coins -= YOUTUBE_CLASSIC_SKIP_COST;
        next.progression.classicIndex += 1;
        next.progression.highestClassicLevel = Math.max(next.progression.highestClassicLevel, next.progression.classicIndex);
        next.activeGame = null;
        await writeSave(next);
        return {
          success: true,
          message: "Skipped.",
          costDeducted: YOUTUBE_CLASSIC_SKIP_COST,
          newCoins: next.progression.coins,
          newProgress: {classicIndex: next.progression.classicIndex + 1},
        };
      });
    },
    async requestPurchase() {
      throw failure("Purchases need an online account.", "purchases-unavailable");
    },
    async loadLeaderboard() {
      const current = profile(await readSave());
      return {
        entries: [{
          userId: LOCAL_PLAYER_ID,
          username: current.username,
          ...(current.avatarUrl ? {avatarUrl: current.avatarUrl} : {}),
          level: current.level,
          xp: current.xp,
          totalWins: current.totalWins ?? 0,
          multiplayerWins: 0,
          bestStreak: current.bestStreak ?? 0,
        }],
        nextCursor: null,
      };
    },
    async updateUsername(name) {
      username = name;
      emit();
      return profile(await readSave());
    },
    async updateAvatar(imageDataUrl) {
      avatarUrl = imageDataUrl;
      emit();
      return profile(await readSave());
    },
    deleteAccount() {
      return mutate(async () => {
        const fresh = createEmptyYouTubeSave(options.contentVersion);
        await writeSave(fresh);
        settled.clear();
      });
    },
    listRaceCategories: unavailable,
    startRace: unavailable,
    readyRace: unavailable,
    submitRaceGuess: unavailable,
    requestRaceHint: unavailable,
    skipRaceRiddle: unavailable,
    resumeRace: unavailable,
    abandonRace: unavailable,
    publishRace: unavailable,
    getRaceChallenge: unavailable,
    getRaceOutcome: unavailable,
    listRaceInbox: unavailable,
    blockRival: unavailable,
    reportRival: unavailable,
    async getRaceAccess() {
      return {enabled: false, locale: "en" as const, reason: "rollout_disabled" as const};
    },
    async recordRaceAnalytics() {
      return {accepted: true as const};
    },
  };
}
