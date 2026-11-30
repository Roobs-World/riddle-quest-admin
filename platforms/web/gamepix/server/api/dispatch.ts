import type {CallableRequest} from "firebase-functions/v2/https";
import {getCurrentClassicRiddle, getCurrentDailyChallenge} from "../../../../../firebase-functions/src/daily/dailyChallenge";
import {getClassicRiddleBuffer} from "../../../../../firebase-functions/src/daily/classicRiddleBuffer";
import {submitSinglePlayerGuess} from "../../../../../firebase-functions/src/gameplay/callables/submitSinglePlayerGuessCallable";
import {completeGame} from "../../../../../firebase-functions/src/gameplay/callables/completeGameCallable";
import {getHint, skipRiddle, spendCoins} from "../../../../../firebase-functions/src/gameplay/callables/gameLogic";
import {getLeaderboard} from "../../../../../firebase-functions/src/gameplay/leaderboard";
import {updateUsername} from "../../../../../firebase-functions/src/profile/updateUsername";
import {runWithJestAccountOperationLease} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {joinLiveRace, retireLiveRaceJoin, confirmLiveGuessReceipt, updateLiveRace, listLiveRaceHistory,
  listLiveRaceChallenges, getLiveRaceChallenge, sendLiveRaceChallenge} from "../../../../../firebase-functions/src/race/api/raceLiveCallables";
import {abandonRaceRun, getRaceAccess, getRaceChallenge, getRaceEntry, getRaceOutcome, listRaceCategories,
  listRaceInbox, publishRaceChallenge, requestRaceHint, resumeRaceRun, skipRaceRiddle, startRaceRun, readyRaceRun,
  submitRaceGuess, findRaceMatch, reserveRaceInvite, cancelRaceInvite} from "../../../../../firebase-functions/src/race/api/raceCallables";
import {blockRival, reportRival} from "../../../../../firebase-functions/src/social/socialSafetyCallables";
import type {GamePixIdentity} from "../auth/identity";
import {publicGamePixProfile} from "./profile";
import {gamePixStorage} from "./storage";

/** Fixed operations, never a browser-selected function, user ID, score or grant. */
const handlers = {
  "riddle.classic": getCurrentClassicRiddle, "riddle.classic-buffer": getClassicRiddleBuffer,
  "riddle.daily": getCurrentDailyChallenge, "guess.submit": submitSinglePlayerGuess,
  "game.complete": completeGame, "hint.request": getHint, "coins.spend": spendCoins,
  "riddle.skip": skipRiddle, "leaderboard.list": getLeaderboard, "profile.username": updateUsername,
  "race.access": getRaceAccess, "race.categories": listRaceCategories, "race.start": startRaceRun,
  "race.ready": readyRaceRun, "race.guess": submitRaceGuess, "race.hint": requestRaceHint,
  "race.skip": skipRaceRiddle, "race.resume": resumeRaceRun, "race.abandon": abandonRaceRun,
  "race.publish": publishRaceChallenge, "race.reserve": reserveRaceInvite, "race.cancel": cancelRaceInvite,
  "race.entry": getRaceEntry, "race.challenge": getRaceChallenge, "race.outcome": getRaceOutcome,
  "race.inbox": listRaceInbox, "race.match": findRaceMatch, "race.live.join": joinLiveRace,
  "race.live.retire": retireLiveRaceJoin, "race.live.receipt": confirmLiveGuessReceipt,
  "race.live.update": updateLiveRace, "race.live.history": listLiveRaceHistory,
  "race.live.inbox": listLiveRaceChallenges, "race.live.challenge": getLiveRaceChallenge,
  "race.live.send": sendLiveRaceChallenge, "safety.block": blockRival, "safety.report": reportRival,
} as const;
export const GAMEPIX_OPERATIONS = new Set<string>([...Object.keys(handlers), "bootstrap", "profile.load",
  "storage.read", "storage.write", "storage.remove", "account.delete", "account.resumeDeletion"]);

export async function dispatchGamePix(identity: GamePixIdentity, operation: string, payload: unknown): Promise<unknown> {
  if (operation === "profile.load") {
    if (!payload || typeof payload !== "object" || Array.isArray(payload) || Object.keys(payload).length) throw new Error("gamepix-invalid-request");
    return runWithJestAccountOperationLease(identity.uid, 60, () => publicGamePixProfile(identity.uid));
  }
  if (["storage.read", "storage.write", "storage.remove"].includes(operation)) return gamePixStorage(identity.uid, operation, payload);
  if (!Object.prototype.hasOwnProperty.call(handlers, operation)) throw new Error("gamepix-invalid-operation");
  const request = {data: payload, auth: {uid: identity.uid,
    token: {provider: "gamepix", accountGeneration: identity.accountGeneration, firebase: {sign_in_provider: "custom"}}}} as unknown as CallableRequest;
  // Every selected canonical handler retains its own schema, account lease and economic authority.
  return handlers[operation as keyof typeof handlers].run(request as never);
}
