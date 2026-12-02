import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LocalGameCompletion, LocalGameProgress} from "../../../../src/gameplay/components/local/LocalGameApp";
import {createCrazyGamesBanner} from "./crazyGamesBanner";
import {createCrazyGamesLeaderboard} from "./crazyGamesLeaderboard";
import type {CrazyGamesApi, CrazyGamesFriendsPage, CrazyGamesSettings} from "./crazyGamesSdk";

const SAVE_KEY = "riddle-quest:progress:v1";
let sessionSequence = 0;
export type CrazyGamesSessionState = Readonly<{
  paused: boolean; busy: boolean; rewardedAvailable: boolean; bannerAvailable: boolean;
  adStatus: "blocked" | "unavailable" | null;
}>;

/** Owns one account generation. Retired sessions cannot save or grant into a new SDK account. */
/** `adsEnabled: false` is CrazyGames Basic Launch: the build makes no ad or banner SDK calls at all. */
export function createCrazyGamesSession(api: CrazyGamesApi, signedIn = false, {adsEnabled = true}: {adsEnabled?: boolean} = {}) {
  const sessionId = ++sessionSequence;
  let active = true;
  let loaded = false;
  let ready = false;
  let gameplayWanted = false;
  let gameplayReported = false;
  let adPending = false;
  let adPlaying = false;
  let authPending = false;
  let midgameDue = false;
  let adBlocked = false;
  let adsDisabled = !adsEnabled;
  let bannersDisabled = !adsEnabled;
  let interstitialsSuppressed = false;
  let adStatus: CrazyGamesSessionState["adStatus"] = null;
  let cancelAd = () => {};
  let background = document.visibilityState !== "visible";
  let paused = background;
  let settings = api.game.settings;
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();
  const stateListeners = new Set<() => void>();
  const subscribe = (callback: () => void) => { stateListeners.add(callback); return () => { stateListeners.delete(callback); }; };
  const assertCurrent = () => { if (!active) throw new Error("crazygames-session-retired"); };
  const audioEnabled = () => active && !background && !adPlaying && !authPending && settings.muteAudio !== true;
  const snapshot = (): CrazyGamesSessionState => ({
    paused, busy: adPending || authPending,
    rewardedAvailable: active && !adBlocked && !adsDisabled && typeof api.ad.requestAd === "function",
    bannerAvailable: active && !adBlocked && !bannersDisabled && !api.game.isOfflineMode && Boolean(api.banner) &&
      !["google_play_store", "apple_store"].includes(api.user.systemInfo.applicationType ?? "web"),
    adStatus,
  });
  let state = snapshot();
  const publishState = () => {
    const nextPaused = !active || background || adPending || authPending;
    if (paused !== nextPaused) {
      paused = nextPaused;
      for (const callback of paused ? pauseListeners : resumeListeners) callback();
    }
    for (const callback of audioListeners) callback(audioEnabled());
    const next = snapshot();
    if (Object.keys(next).some(key => next[key as keyof typeof next] !== state[key as keyof typeof state])) {
      state = next;
      for (const callback of stateListeners) callback();
    }
  };
  const reportGameplay = () => {
    // CrazyGames owns focus reporting; only real game/modal boundaries emit these events.
    const playing = active && ready && gameplayWanted && !adPending && !authPending;
    if (playing === gameplayReported) return;
    gameplayReported = playing;
    try { if (playing) api.game.gameplayStart(); else api.game.gameplayStop(); } catch { /* Telemetry cannot undo progress. */ }
  };
  const leaderboard = createCrazyGamesLeaderboard(api, {isCurrent: () => active, isSignedIn: () => signedIn});
  const banner = createCrazyGamesBanner(api, {
    isAllowed: () => active && !paused && !gameplayWanted && state.bannerAvailable,
    subscribe,
    onUnavailable: () => { bannersDisabled = true; publishState(); },
  });
  const visibility = () => { background = document.visibilityState !== "visible"; publishState(); };
  const pageHide = () => { background = true; publishState(); };
  const settingsChanged = (next: CrazyGamesSettings) => { settings = next; publishState(); };
  api.game.addSettingsChangeListener(settingsChanged);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", pageHide);
  window.addEventListener("pageshow", visibility);
  try { api.game.loadingStart(); } catch { /* Loading telemetry does not own gameplay. */ }
  if (adsEnabled && !api.game.isOfflineMode && api.ad.hasAdblock) {
    void Promise.resolve().then(() => api.ad.hasAdblock!()).then(blocked => {
      if (!active) return;
      adBlocked = blocked === true;
      if (adBlocked) adStatus = "blocked";
      publishState();
    }).catch(() => { /* Failed detection never blocks core gameplay or invents an ad result. */ });
  }

  const requestVideo = (kind: "midgame" | "rewarded"): Promise<boolean> => {
    if (!active || !ready || adPending || authPending || background || adBlocked || adsDisabled ||
      (kind === "midgame" && (api.game.isOfflineMode || interstitialsSuppressed))) return Promise.resolve(false);
    adPending = true;
    adStatus = null;
    reportGameplay(); publishState();
    return new Promise(resolve => {
      let ended = false;
      const end = (finished: boolean, error?: unknown) => {
        if (ended) return;
        ended = true;
        adPending = false;
        adPlaying = false;
        cancelAd = () => {};
        if (active && error !== undefined) {
          const code = typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
          if (code === "adsDisabled" || code === "adsDisabledBasicLaunch") adsDisabled = true;
          if (code === "adblock") adBlocked = true;
          if (kind === "rewarded") adStatus = adBlocked ? "blocked" : "unavailable";
        }
        if (active) { publishState(); reportGameplay(); }
        resolve(finished && active);
      };
      cancelAd = () => end(false);
      try {
        api.ad.requestAd(kind, {
          adStarted() { if (!ended && active) { adPlaying = true; publishState(); } },
          adFinished() { end(true); },
          adError(error) { end(false, error ?? {code: "other"}); },
        });
      } catch (error) { end(false, error ?? {code: "other"}); }
    });
  };

  const sdk: YouTubeSdkPort = {
    inPlayablesEnvironment: true,
    firstFrameReady() {},
    gameReady() {
      if (!active || ready) return;
      ready = true;
      try { api.game.loadingStop(); } catch { /* Loading telemetry does not own gameplay. */ }
      reportGameplay();
    },
    async loadData() {
      assertCurrent();
      const data = api.data.getItem(SAVE_KEY);
      if (data !== null && typeof data !== "string") throw new Error("crazygames-invalid-save");
      loaded = true;
      return data ?? "";
    },
    async saveData(data) {
      assertCurrent();
      if (!loaded) throw new Error("crazygames-save-before-load");
      if (new TextEncoder().encode(data).byteLength > 950_000) throw new Error("crazygames-save-limit");
      api.data.setItem(SAVE_KEY, data);
    },
    async getLanguage() { assertCurrent(); return api.user.systemInfo?.locale || navigator.language || "en"; },
    isAudioEnabled: audioEnabled,
    onAudioEnabledChange(callback) { audioListeners.add(callback); callback(audioEnabled()); return () => { audioListeners.delete(callback); }; },
    onPause(callback) { pauseListeners.add(callback); if (paused) callback(); return () => { pauseListeners.delete(callback); }; },
    onResume(callback) { resumeListeners.add(callback); return () => { resumeListeners.delete(callback); }; },
    logError() {},
    logWarning() {},
  };
  let friendsRequest: {page: number; result: Promise<CrazyGamesFriendsPage>} | undefined;
  let lastFriendsAt = -Infinity;
  let lastFriendsPage: CrazyGamesFriendsPage | undefined;
  const reportCompletion = (completion: Pick<LocalGameCompletion, "kind" | "totalWins" | "newlyUnlockedAchievementIds">) => {
    if (!active) return;
    leaderboard.onCompletionCommitted(completion);
    if (completion.kind === "win" && (completion.newlyUnlockedAchievementIds?.length ?? 0) > 0) {
      try { api.game.happytime(); } catch { /* Celebration is optional. */ }
    }
  };
  return {
    sdk,
    subscribe,
    isCurrent: () => active,
    getState: () => state,
    bannerId: `riddle-quest-cg-menu-${sessionId}`,
    attachMenuBanner: banner.attach,
    friendsAvailable: signedIn && api.user.isUserAccountAvailable && !api.game.isOfflineMode && typeof api.user.listFriends === "function",
    async listFriends(page: number) {
      assertCurrent();
      if (!signedIn || !api.user.isUserAccountAvailable || api.game.isOfflineMode || !api.user.listFriends ||
        !Number.isSafeInteger(page) || page < 1 || background || authPending || adPending) throw new Error("crazygames-friends-unavailable");
      if (friendsRequest) {
        if (friendsRequest.page === page) return friendsRequest.result;
        throw new Error("crazygames-friends-request-in-progress");
      }
      const wait = 250 - (performance.now() - lastFriendsAt);
      if (wait > 0 && lastFriendsPage?.page === page) return lastFriendsPage;
      const result = Promise.resolve().then(async () => {
        if (wait > 0) await new Promise<void>(resolve => setTimeout(resolve, Math.ceil(wait)));
        assertCurrent();
        if (background || authPending || adPending) throw new Error("crazygames-friends-unavailable");
        lastFriendsAt = performance.now();
        return api.user.listFriends!({page, size: 10});
      }).then(response => {
        assertCurrent();
        if (!response || response.page !== page || response.size !== 10 || !Array.isArray(response.friends) ||
          response.friends.length > 10 || typeof response.hasMore !== "boolean" ||
          response.friends.some(friend => !friend || typeof friend.id !== "string" || typeof friend.username !== "string" ||
            typeof friend.profilePictureUrl !== "string")) throw new Error("crazygames-invalid-friends");
        lastFriendsPage = response;
        return response;
      }).finally(() => { if (friendsRequest?.result === result) friendsRequest = undefined; });
      friendsRequest = {page, result};
      return result;
    },
    requestRewardedHint: () => requestVideo("rewarded"),
    requestRewardedAd: () => requestVideo("rewarded"),
    setInterstitialsSuppressed(value: boolean) { if (active) interstitialsSuppressed = value; },
    queueMidgame() { if (active) midgameDue = true; },
    async runDialog<T>(operation: () => Promise<T>): Promise<T> {
      assertCurrent();
      if (adPending || authPending || background) throw new Error("crazygames-dialog-unavailable");
      authPending = true;
      reportGameplay(); publishState();
      try { const result = await operation(); assertCurrent(); return result; }
      finally { authPending = false; if (active) { publishState(); reportGameplay(); } }
    },
    async onBeforeResultDismiss() {
      if (!midgameDue) return;
      midgameDue = false;
      await requestVideo("midgame");
    },
    retire() {
      if (!active) return;
      active = false;
      cancelAd();
      leaderboard.retire(); banner.retire();
      reportGameplay();
      if (!ready) { try { api.game.loadingStop(); } catch { /* Balance an interrupted load. */ } }
      try { api.game.clearGameContext(); } catch { /* Optional support context. */ }
      publishState();
      api.game.removeSettingsChangeListener(settingsChanged);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pageHide);
      window.removeEventListener("pageshow", visibility);
      pauseListeners.clear(); resumeListeners.clear(); audioListeners.clear(); stateListeners.clear();
    },
    onGameplayActivityChange(playing: boolean) { if (!active) return; gameplayWanted = playing; reportGameplay(); },
    onProgressCommitted(progress: LocalGameProgress) {
      if (!active) return;
      try {
        if (Number.isInteger(progress.classicCompleted) && progress.classicCompleted >= 0 && progress.classicTotal > 0) {
          api.game.reportGameCompletedPercentage(Math.min(100, Math.floor(progress.classicCompleted / progress.classicTotal * 100)));
        }
        if (progress.mode) api.game.setGameContext({mode: progress.mode, classicLevel: progress.classicCompleted + 1, locale: progress.locale});
        else api.game.clearGameContext();
      } catch { /* Optional telemetry is never save authority. */ }
    },
    async login() {
      if (!active || adPending || authPending || background || api.game.isOfflineMode || !api.user.isUserAccountAvailable) return;
      authPending = true;
      reportGameplay(); publishState();
      try { await api.user.showAuthPrompt(); }
      finally { authPending = false; if (active) { publishState(); reportGameplay(); } }
    },
    onCompletionCommitted(completion: Pick<LocalGameCompletion, "kind" | "totalWins" | "newlyUnlockedAchievementIds">) {
      if (!active) return;
      gameplayWanted = false;
      midgameDue = completion.kind !== "skip";
      reportGameplay();
      reportCompletion(completion);
    },
    // Hosted score reads may finish after the player has started another round.
    // Only the actual activity callback and result boundary own that lifecycle.
    onHostedCompletionCommitted: reportCompletion,
  };
}

export type CrazyGamesSession = ReturnType<typeof createCrazyGamesSession>;
