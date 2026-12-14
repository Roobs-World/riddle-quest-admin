import {createKongregateSession} from "./KongregateSdkPort";
import type {KongregateApi, KongregateIdentity} from "./kongregateSdk";

const savedProgress = {totalWins: 23, highestClassicLevel: 17, bestDailyStreak: 5};
const expectedStatistics = [
  ["RiddlesSolved", 23],
  ["HighestClassicLevel", 17],
  ["BestDailyStreak", 5],
];

function fixture(initialId = 42) {
  let identity: KongregateIdentity = {id: initialId, username: initialId ? "Solver" : "Guest", guest: initialId === 0};
  const submit = jest.fn();
  const api: KongregateApi = {
    services: {
      getUserId: () => identity.id,
      getUsername: () => identity.username,
      isGuest: () => identity.guest,
      isKongregate: () => true,
      addEventListener() {},
      showRegistrationBox() {},
    },
    stats: {submit},
  };
  return {
    api,
    submit,
    session: createKongregateSession(api, identity),
    changeUser(id: number) { identity = {id, username: id ? "Other Solver" : "Guest", guest: id === 0}; },
  };
}

describe("Kongregate progress statistics", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  let stored: Map<string, string>;
  let setItem: jest.Mock;

  beforeEach(() => {
    stored = new Map();
    setItem = jest.fn((key: string, value: string) => { stored.set(key, value); });
    Object.defineProperty(globalThis, "window", {configurable: true, value: {localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem,
    }}});
  });

  afterEach(() => {
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  });

  it("resubmits committed maxima on each ready session without changing the save or awarding a win", async () => {
    const {api, session, submit} = fixture();
    stored.set("riddle-quest:kongregate:save:v1:user:42", "stored-save-awaiting-validation");
    expect(await session.sdk.loadData()).toBe("stored-save-awaiting-validation");
    expect(submit).not.toHaveBeenCalled();

    session.onProgressReady(savedProgress);
    expect(submit.mock.calls).toEqual(expectedStatistics);
    expect(setItem).not.toHaveBeenCalled();

    session.retire();
    const nextSession = createKongregateSession(api, {id: 42, username: "Solver", guest: false});
    nextSession.onProgressReady(savedProgress);
    expect(submit.mock.calls).toEqual([...expectedStatistics, ...expectedStatistics]);
    expect(setItem).not.toHaveBeenCalled();
  });

  it("never submits guest statistics or transfers the guest save when a user signs in", async () => {
    const {session, api, changeUser, submit} = fixture(0);
    stored.set("riddle-quest:kongregate:save:v1:guest", "guest-save");
    session.onProgressReady(savedProgress);
    session.onCompletionCommitted({kind: "win", ...savedProgress});
    expect(submit).not.toHaveBeenCalled();

    changeUser(64);
    const member = createKongregateSession(api, {id: 64, username: "Other Solver", guest: false});
    expect(await member.sdk.loadData()).toBe("");
    expect(stored.get("riddle-quest:kongregate:save:v1:guest")).toBe("guest-save");
    expect(setItem).not.toHaveBeenCalled();
  });

  it("drops late readiness and completion callbacks after retirement or an account switch", async () => {
    const first = fixture();
    first.session.retire();
    first.session.onProgressReady(savedProgress);
    first.session.onCompletionCommitted({kind: "win", ...savedProgress});
    expect(first.submit).not.toHaveBeenCalled();

    const second = fixture();
    second.changeUser(65);
    second.session.onProgressReady(savedProgress);
    second.session.onCompletionCommitted({kind: "win", ...savedProgress});
    expect(second.submit).not.toHaveBeenCalled();
    await expect(second.session.sdk.saveData("old-account-data")).rejects.toThrow("kongregate-session-retired");
    expect(setItem).not.toHaveBeenCalled();
  });

  it("gives replacement sessions distinct mount keys even when the account ID returns or stays the same", () => {
    const {api, session, changeUser} = fixture();
    session.retire();
    const renamed = createKongregateSession(api, {id: 42, username: "New Name", guest: false});
    changeUser(64);
    const differentAccount = createKongregateSession(api, {id: 64, username: "Other Solver", guest: false});
    changeUser(42);
    const returnedAccount = createKongregateSession(api, {id: 42, username: "Solver", guest: false});

    expect(new Set([session, renamed, differentAccount, returnedAccount].map(({instanceKey}) => instanceKey)).size).toBe(4);
    expect(returnedAccount.identity.id).toBe(session.identity.id);
    expect(renamed.identity.id).toBe(session.identity.id);
  });

  it("only publishes winning completion maxima and rejects unsupported statistic values", () => {
    const {session, submit} = fixture();
    session.onCompletionCommitted({kind: "loss", ...savedProgress});
    session.onCompletionCommitted({kind: "skip", ...savedProgress});
    session.onProgressReady({totalWins: Number.NaN, highestClassicLevel: -1, bestDailyStreak: 2_147_483_648});
    expect(submit).not.toHaveBeenCalled();

    session.onCompletionCommitted({kind: "win", ...savedProgress});
    expect(submit.mock.calls).toEqual(expectedStatistics);
  });

  it("continues submitting the other maxima if the provider rejects one call", () => {
    const {session, submit} = fixture();
    submit.mockImplementationOnce(() => { throw new Error("temporarily unavailable"); });
    expect(() => session.onProgressReady(savedProgress)).not.toThrow();
    expect(submit.mock.calls).toEqual(expectedStatistics);
    expect(setItem).not.toHaveBeenCalled();
  });
});
