import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LocalGameCompletion} from "../../../../src/gameplay/components/local/LocalGameApp";
import type {AccountScope, NewgroundsConnection} from "./NewgroundsConnection";
import type {NewgroundsConfig} from "./newgroundsConfig";

/** A cloud save is owned by its validated provider session; guest storage is never migrated. */
export function createNewgroundsGameSession(connection: NewgroundsConnection, scope: AccountScope, config: NewgroundsConfig) {
  let active = true, loaded = false, awardsValidated = false;
  const current = () => active && connection.isCurrent(scope);
  const assertCurrent = () => { if (!current()) throw new Error("newgrounds-account-retired"); };
  const canPlay = () => current() && !connection.view().paused;
  const guestSaveKey = "riddle-quest:newgrounds:guest:save:v1";
  const confirmedMedals = new Set<number>();
  const lastScores = new Map<number, number>();
  let awardQueue = Promise.resolve();
  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() {},
    gameReady() {},
    async loadData() {
      assertCurrent();
      try {
        const data = scope.user && scope.sessionId ? await connection.api.loadSave(scope.sessionId) : window.localStorage.getItem(guestSaveKey) ?? "";
        assertCurrent(); loaded = true; return data;
      } catch (error) { if (current()) connection.reportFailure(error); throw error; }
    },
    async saveData(data) {
      assertCurrent();
      if (!loaded) throw new Error("newgrounds-save-before-load");
      try {
        if (scope.user && scope.sessionId) await connection.api.saveData(scope.sessionId, data);
        else window.localStorage.setItem(guestSaveKey, data);
        assertCurrent();
      } catch (error) { if (current()) connection.reportFailure(error); throw error; }
    },
    async getLanguage() { return navigator.language || "en"; },
    isAudioEnabled: canPlay,
    onAudioEnabledChange(callback) { return connection.subscribe(() => callback(canPlay())); },
    onPause(callback) {
      const changed = () => { if (!canPlay()) callback(); };
      const unsubscribe = connection.subscribe(changed);
      window.addEventListener("pagehide", callback);
      changed();
      return () => { unsubscribe(); window.removeEventListener("pagehide", callback); };
    },
    onResume(callback) {
      const changed = () => { if (canPlay()) callback(); };
      return connection.subscribe(changed);
    },
    logError() {},
    logWarning() {},
  };
  return {
    scope, sdk,
    retire() { active = false; },
    onCompletionCommitted(completion: LocalGameCompletion) {
      if (!current() || !scope.user || !scope.sessionId || config.apiEncryption !== "disabled-in-project") return;
      const sessionId = scope.sessionId;
      // Capture the committed account before queuing. Old account work cannot post as a new login.
      awardQueue = awardQueue.then(async () => {
        assertCurrent();
        if (!awardsValidated) { await connection.api.validateAwards(sessionId); assertCurrent(); awardsValidated = true; }
        for (const achievement of completion.unlockedAchievementIds ?? []) {
          const medal = config.medals[achievement];
          if (!medal || confirmedMedals.has(medal)) continue;
          assertCurrent(); await connection.api.unlockMedal(sessionId, medal); assertCurrent(); confirmedMedals.add(medal);
        }
        if (completion.kind !== "win") return;
        for (const key of ["totalWins", "highestClassicLevel", "bestDailyStreak"] as const) {
          const id = config.scoreboards[key], value = completion[key];
          if (id === null || value <= (lastScores.get(id) ?? -1)) continue;
          assertCurrent(); await connection.api.postScore(sessionId, id, value); assertCurrent(); lastScores.set(id, value);
        }
      }).catch(error => { if (current()) connection.reportFailure(error); });
    },
  };
}
export type NewgroundsGameSession = ReturnType<typeof createNewgroundsGameSession>;
