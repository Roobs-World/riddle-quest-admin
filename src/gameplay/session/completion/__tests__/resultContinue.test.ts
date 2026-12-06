import {describe, expect, it, jest} from "@jest/globals";
import {createInitialGameSession, type GameSessionState} from "../../gameSession";
import {createResultContinue} from "../resultContinue";

const completed = (gameMode: "classic" | "challenge" = "classic"): GameSessionState => ({
  ...createInitialGameSession(), initialized: true, gameMode,
  user: {uid: "guest", isAnonymous: true, accountGeneration: "generation-1"},
  riddle: {riddleId: "riddle-1", sessionToken: "session-1", gameMode, text: "A riddle", answerLength: 5,
    attemptsUsed: 1, awaitingContinue: false, hasUsedContinue: false},
  lastOutcome: {id: "outcome-1", kind: "win", riddleId: "riddle-1", sessionToken: "session-1", gameMode, attempts: 1, isCorrect: true},
  completionAcknowledged: true,
});
const deferred = () => {
  let resolve = () => {};
  const promise = new Promise<void>(done => {resolve = done;});
  return {promise, resolve};
};
const fixture = (initial = completed()) => {
  let state = initial, blocked = false, recovery = false;
  const pending = deferred();
  const beforeContinue = jest.fn(() => pending.promise);
  const advance = jest.fn();
  const controller = createResultContinue({read: () => state, blocked: () => blocked,
    recoveryPending: () => recovery, beforeContinue, advance});
  return {controller, pending, beforeContinue, advance, change: (update: Partial<GameSessionState>) => {state = {...state, ...update};},
    block: () => {blocked = true;}, recover: () => {recovery = true;}};
};

describe("target-owned result continuation", () => {
  it.each(["classic", "challenge"] as const)("waits for the optional break after an acknowledged %s result", async mode => {
    const f = fixture(completed(mode));
    const next = f.controller.continue();
    expect(f.beforeContinue).toHaveBeenCalledTimes(1);
    expect(f.advance).not.toHaveBeenCalled();
    f.pending.resolve(); await next;
    expect(f.advance).toHaveBeenCalledTimes(1);
  });

  it("admits one break while repeated result clicks are pending, and never repeats it for the same result", async () => {
    const f = fixture();
    const next = f.controller.continue();
    await f.controller.continue();
    expect(f.beforeContinue).toHaveBeenCalledTimes(1);
    f.pending.resolve(); await next;
    expect(f.advance).toHaveBeenCalledTimes(1);
    // A failed next-question fetch may be retried without replaying the ad.
    await f.controller.continue();
    expect(f.beforeContinue).toHaveBeenCalledTimes(1);
    expect(f.advance).toHaveBeenCalledTimes(2);
  });

  it("preserves provisional Classic Next without requesting a break", async () => {
    const f = fixture({...completed(), completionAcknowledged: false});
    await f.controller.continue();
    expect(f.beforeContinue).not.toHaveBeenCalled();
    expect(f.advance).toHaveBeenCalledTimes(1);
  });

  it.each([
    {name: "unacknowledged Daily", update: {...completed("challenge"), completionAcknowledged: false}},
    {name: "active puzzle", update: {lastOutcome: null}},
    {name: "unconfirmed guess", update: {guessPending: true}},
    {name: "unconfirmed spend", update: {pendingCoinSpend: {requestId: "spend", previousCoins: 50}}},
    {name: "paused game", update: {paused: true}},
    {name: "retired question", update: {riddle: {...completed().riddle!, sessionToken: "new-session"}}},
    {name: "loss", update: {lastOutcome: {...completed().lastOutcome!, kind: "loss" as const, isCorrect: false}}},
  ])("does not insert a break or advance an $name", async ({update}) => {
    const f = fixture(); f.change(update);
    await f.controller.continue();
    expect(f.beforeContinue).not.toHaveBeenCalled();
    expect(f.advance).not.toHaveBeenCalled();
  });

  it.each(["block", "recover"] as const)("does not begin while the target reports %s", async operation => {
    const f = fixture(); f[operation]();
    await f.controller.continue();
    expect(f.beforeContinue).not.toHaveBeenCalled();
    expect(f.advance).not.toHaveBeenCalled();
  });

  it.each([
    {name: "account", update: {user: {...completed().user!, uid: "replacement"}}},
    {name: "account generation", update: {user: {...completed().user!, accountGeneration: "generation-2"}}},
    {name: "outcome", update: {lastOutcome: {...completed().lastOutcome!, sessionToken: "replacement"}}},
    {name: "new mutation", update: {guessPending: true}},
  ])("does not advance after the $name changes during the break", async ({update}) => {
    const f = fixture(); const next = f.controller.continue(); f.change(update);
    f.pending.resolve(); await next;
    expect(f.advance).not.toHaveBeenCalled();
  });

  it("does not advance a retired component", async () => {
    const f = fixture(); const next = f.controller.continue(); f.controller.retire();
    f.pending.resolve(); await next;
    expect(f.advance).not.toHaveBeenCalled();
  });

  it("allows next-question preparation while background pause remains after the break", async () => {
    const f = fixture(); const next = f.controller.continue(); f.change({paused: true});
    f.pending.resolve(); await next;
    expect(f.advance).toHaveBeenCalledTimes(1);
  });

  it("advances when the optional provider rejects", async () => {
    const advance = jest.fn();
    const controller = createResultContinue({read: completed, blocked: () => false, recoveryPending: () => false,
      beforeContinue: async () => {throw new Error("No ad available");}, advance});
    await controller.continue();
    expect(advance).toHaveBeenCalledTimes(1);
  });
});
