import type {GameSessionState} from "../gameSessionTypes";
import {completionPresentationKey, isCompletionAdvancePending} from "./completionPresentation";

type ResultContinueState = Pick<GameSessionState,
  "initialized" | "user" | "riddle" | "lastOutcome" | "gameMode" | "profile" |
  "completionAcknowledged" | "guessPending" | "pendingCoinSpend" | "paused">;

/** A target may insert a break only at an owned, acknowledged single-player result. */
export function createResultContinue(options: {
  read: () => ResultContinueState;
  blocked: () => boolean;
  recoveryPending: () => boolean;
  beforeContinue: () => Promise<void>;
  advance: () => void;
}) {
  let active = true;
  let pending = false;
  let attempted: string | undefined;
  const identity = (state: ResultContinueState) => state.user && state.lastOutcome
    ? JSON.stringify([state.user.uid, state.user.accountGeneration ?? null, completionPresentationKey(state.lastOutcome)])
    : undefined;
  const settledWin = (state: ResultContinueState) => state.initialized && state.lastOutcome?.kind === "win" &&
    state.riddle?.riddleId === state.lastOutcome.riddleId && state.riddle.sessionToken === state.lastOutcome.sessionToken &&
    state.riddle.gameMode === state.lastOutcome.gameMode && state.gameMode === state.lastOutcome.gameMode &&
    !state.guessPending && !state.pendingCoinSpend && !options.recoveryPending() && !isCompletionAdvancePending(state);
  return {
    async continue() {
      const state = options.read();
      const owner = identity(state);
      if (!active || pending || !owner || !settledWin(state) || state.paused || options.blocked()) return;
      pending = true;
      try {
        // Provisional Classic may already advance; it must never request an ad.
        if (state.completionAcknowledged && attempted !== owner) {
          attempted = owner;
          try {await options.beforeContinue();} catch { /* Optional provider failure cannot block the next riddle. */ }
        }
        const current = options.read();
        // Backgrounding may persist after an ad, but it does not transfer ownership.
        if (active && owner === identity(current) && settledWin(current)) options.advance();
      } finally {
        pending = false;
      }
    },
    retire() {active = false;},
  };
}
