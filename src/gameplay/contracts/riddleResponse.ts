import type {BridgeRiddle} from "../../platform/bridge/messages";
import type {CurrentRiddleResponse} from "../../platform/firebase/gameFunctions";

/** Maps riddle response. */
export const mapRiddleResponse = (response: CurrentRiddleResponse, gameMode: "classic" | "challenge"): BridgeRiddle => {
  if (gameMode === "challenge" && response.hasCompletedToday === true) {
    throw Object.assign(new Error("Today's daily challenge is already complete."), {code: "daily-completed"});
  }
  /** Provides question behavior. */
  const question = response.challenge?.questions[0];
  if (gameMode === "challenge" && !question && response.error === "No daily challenge available at the moment.") {
    throw Object.assign(new Error(response.error), {code: "daily-unavailable"});
  }
  if (!question || response.error) {
    throw new Error(response.error || "No riddle was returned.");
  }

  return {
    riddleId: question.riddleId,
    text: question.text,
    answerLength: question.answerLength,
    ...(question.evaluation ? {evaluation: question.evaluation} : {}),
    ...(question.revealedHints ? {revealedHints: question.revealedHints} : {}),
    ...(question.acceptedGuesses ? {acceptedGuesses: question.acceptedGuesses} : {}),
    sessionToken: question.sessionToken,
    gameMode,
    index: question.questionNumber,
    attemptsUsed: question.attemptsUsed,
    hasUsedContinue: question.hasUsedContinue,
    awaitingContinue: question.awaitingContinue,
  };
};
