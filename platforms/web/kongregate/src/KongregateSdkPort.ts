import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LocalGameCompletion, LocalGameProgress} from "../../../../src/gameplay/components/local/LocalGameApp";
import {readKongregateIdentity, type KongregateApi, type KongregateIdentity} from "./kongregateSdk";

const initializedUsers = new Set<number>();
const MAX_STATISTIC = 2_147_483_647;
let sessionSequence = 0;

/** A game session owns a single immutable account scope; no guest progress is transferred. */
export function createKongregateSession(api: KongregateApi, identity: KongregateIdentity) {
  let active = true;
  const saveKey = `riddle-quest:kongregate:save:v1:${identity.guest ? "guest" : `user:${identity.id}`}`;
  const isCurrent = (): boolean => {
    if (!active) return false;
    try { return readKongregateIdentity(api).id === identity.id; } catch { return false; }
  };
  const assertCurrent = (): void => {
    if (!isCurrent()) throw new Error("kongregate-session-retired");
  };
  const submit = (name: string, value: number): void => {
    if (!isCurrent() || identity.guest || !Number.isSafeInteger(value) || value < 0 || value > MAX_STATISTIC) return;
    // Native submission is fire-and-forget. It is not an acceptance receipt or reward authority.
    try { api.stats.submit(name, value); } catch { /* Statistics never undo a committed local save. */ }
  };
  const submitProgress = (progress: LocalGameProgress): void => {
    submit("RiddlesSolved", progress.totalWins);
    submit("HighestClassicLevel", progress.highestClassicLevel);
    submit("BestDailyStreak", progress.bestDailyStreak);
  };
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() {},
    gameReady() {
      if (!isCurrent() || identity.guest || initializedUsers.has(identity.id)) return;
      initializedUsers.add(identity.id);
      submit("initialized", 1);
    },
    async loadData() {
      assertCurrent();
      return window.localStorage.getItem(saveKey) ?? "";
    },
    async saveData(data) {
      assertCurrent();
      window.localStorage.setItem(saveKey, data);
    },
    async getLanguage() {
      assertCurrent();
      return navigator.language || "en";
    },
    isAudioEnabled: () => isCurrent() && document.visibilityState === "visible",
    onAudioEnabledChange(callback) {
      const changed = () => callback(isCurrent() && document.visibilityState === "visible");
      document.addEventListener("visibilitychange", changed);
      return () => document.removeEventListener("visibilitychange", changed);
    },
    onPause(callback) {
      const hidden = () => { if (document.visibilityState !== "visible") callback(); };
      document.addEventListener("visibilitychange", hidden);
      window.addEventListener("pagehide", callback);
      hidden();
      return () => {
        document.removeEventListener("visibilitychange", hidden);
        window.removeEventListener("pagehide", callback);
      };
    },
    onResume(callback) {
      const visible = () => { if (isCurrent() && document.visibilityState === "visible") callback(); };
      document.addEventListener("visibilitychange", visible);
      window.addEventListener("pageshow", visible);
      window.addEventListener("focus", visible);
      return () => {
        document.removeEventListener("visibilitychange", visible);
        window.removeEventListener("pageshow", visible);
        window.removeEventListener("focus", visible);
      };
    },
    logError() {},
    logWarning() {},
  };
  return {
    instanceKey: ++sessionSequence,
    identity,
    sdk,
    retire: () => { active = false; },
    login() {
      if (!isCurrent() || !identity.guest || document.visibilityState !== "visible") return;
      api.services.showRegistrationBox();
    },
    onProgressReady: submitProgress,
    onCompletionCommitted(completion: LocalGameCompletion) {
      if (completion.kind !== "win") return;
      submitProgress(completion);
    },
  };
}

export type KongregateSession = ReturnType<typeof createKongregateSession>;
