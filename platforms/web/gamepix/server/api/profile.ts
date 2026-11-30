import {getUser} from "../../../../../firebase-functions/src/gameplay/firestoreService";
export const publicGamePixProfile = async (uid: string) => {
  /** Provides r. */
  const user = await getUser(uid);
  if (!user) throw new Error("gamepix-user-not-found");
  return {
    username: user.username,
    coins: user.coins,
    level: user.stats.level,
    xp: user.stats.xp,
    winStreak: user.stats.winStreak,
    gamesPlayed: user.stats.gamesPlayed,
    wins: user.stats.wins,
    achievements: user.unlockedAchievements.map((entry) => entry.achievementId),
    classicIndex: user.progress.classicIndex,
    ...(user.avatarUrl ? {avatarUrl: user.avatarUrl} : {}),
    dailyChallengeIndex: user.progress.dailyChallengeIndex,
    dailyChallengeCurrentQuestion: user.progress.dailyChallengeCurrentQuestion,
    dailyPuzzlesCompleted: user.stats.dailyPuzzlesCompleted,
    bestStreak: user.stats.bestStreak,
    totalWordsGuessed: user.stats.totalWordsGuessed,
    winRate: user.stats.winRate,
    averageGuesses: user.stats.averageGuesses,
    totalScore: user.stats.totalScore,
    highestLevelClassic: user.stats.highestLevelClassic,
    challengeWins: user.stats.challengeWins,
    totalWins: user.stats.totalWins,
    totalGuessesInWins: user.stats.totalGuessesInWins,
    totalHintsUsed: user.stats.totalHintsUsed,
    multiplayerGamesPlayed: user.stats.multiplayerGamesPlayed,
    multiplayerWins: user.stats.multiplayerWins,
    multiplayerChallengesCreated: user.stats.multiplayerChallengesCreated,
    hasPurchasedApp: user.hasPurchasedApp,
  };
};

