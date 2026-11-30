import {createHash} from "node:crypto";
import type {Firestore, Transaction} from "firebase-admin/firestore";
import {reserveUsernameForNewUser} from "../../../../../firebase-functions/src/profile/usernameReservations";
import type {CrazyGamesIdentity} from "./identity";

/** New server-owned economy; SDK Data-module balances are never accepted here. */
export function createReservedCrazyGamesUser(transaction: Transaction, db: Firestore, identity: CrazyGamesIdentity) {
  const now = identity.generationStartedAtMs;
  const username = `Player ${createHash("sha256").update(identity.uid).digest("hex").slice(0, 17)}`;
  return {
    userId: identity.uid, email: `${identity.uid}@players.crazygames.invalid`, username,
    crazyGamesIdentityId: identity.identityId, crazyGamesGameId: identity.gameId,
    crazyGamesAccountGeneration: identity.accountGeneration,
    coins: 300, hasPurchasedApp: false, hasActiveSubscription: false, notificationsEnabled: true,
    createdAt: now, registeredAt: now, lastLogin: now, preferredLanguage: "en",
    stats: {xp: 0, level: 1, dailyPuzzlesCompleted: 0, bestStreak: 0, totalWordsGuessed: 0, winRate: 0,
      averageGuesses: 0, totalScore: 0, highestLevelClassic: 0, gamesPlayed: 0, wins: 0, challengeWins: 0,
      winStreak: 0, totalWins: 0, totalGuessesInWins: 0, totalHintsUsed: 0, multiplayerGamesPlayed: 0,
      multiplayerWins: 0, multiplayerChallengesCreated: 0},
    progress: {classicIndex: 1, dailyChallengeIndex: 0, dailyChallengeCurrentQuestion: 0}, unlockedAchievements: [],
    ...reserveUsernameForNewUser(transaction, db, identity.uid, username),
  };
}
