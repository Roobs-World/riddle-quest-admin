import {context, exitExpandedMode, getWebViewMode, navigateTo, showLoginPrompt, showShareSheet, showToast} from "@devvit/client";
import {createRedditNativeActions} from "../RedditNativeActions";

jest.mock("@devvit/client", () => ({context: {postId: "t3_example", subredditName: "riddle_quest_dev"},
  exitExpandedMode: jest.fn(), getWebViewMode: jest.fn(() => "expanded"), navigateTo: jest.fn(),
  showLoginPrompt: jest.fn(), showShareSheet: jest.fn(), showToast: jest.fn(), getShareData: jest.fn()}));
jest.mock("../../../../../../src/localization/browser/i18n", () => ({tr: (key: string) => key}));

const challengeId = `live_${"a".repeat(64)}`;
const click = {type: "click", isTrusted: true} as MouseEvent;
beforeEach(() => {jest.clearAllMocks(); jest.mocked(getWebViewMode).mockReturnValue("expanded"); jest.mocked(showShareSheet).mockResolvedValue();});

it("shares only a bounded invitation handle and makes no reward or acceptance claim", async () => {
  const actions = createRedditNativeActions({isActive: () => true, flush: async () => undefined, liveSharing: true});
  expect(actions.sharing.rewardCoins).toBe(0);
  expect(actions.sharing.inviteLabel).toBe("VictoryModal.INVITE_FRIEND");
  await expect(actions.sharing.shareLiveRace!({challengeId})).resolves.toBe("success");
  expect(showShareSheet).toHaveBeenCalledWith({title: "Riddle Quest", text: "RaceTo10.CHALLENGE_FRIEND",
    data: JSON.stringify({v: 1, kind: "live-race", challengeId})});
  expect(showToast).not.toHaveBeenCalled();
});

it("rejects fabricated challenge payloads before opening Reddit sharing", async () => {
  const actions = createRedditNativeActions({isActive: () => true, flush: async () => undefined, liveSharing: true});
  await expect(actions.sharing.shareLiveRace!({challengeId: "https://attacker.example"})).resolves.toBe("error");
  expect(showShareSheet).not.toHaveBeenCalled();
  expect(showToast).toHaveBeenCalledTimes(1);
});

it("retires late share results and prevents duplicate or stale host actions", async () => {
  let active = true;
  let resolve!: () => void;
  jest.mocked(showShareSheet).mockReturnValue(new Promise<void>(done => {resolve = done;}));
  const actions = createRedditNativeActions({isActive: () => active, flush: async () => undefined, liveSharing: true});
  const pending = actions.sharing.shareLiveRace!({challengeId});
  await expect(actions.sharing.shareLiveRace!({challengeId})).resolves.toBe("cancelled");
  active = false;
  resolve();
  await expect(pending).resolves.toBe("cancelled");
  actions.sharing.shareInvite(); await actions.openCommunity(); await actions.openTerms(); await actions.openPrivacy();
  await actions.returnToPost(click);
  expect(showShareSheet).toHaveBeenCalledTimes(1);
  expect(navigateTo).not.toHaveBeenCalled();
  expect(exitExpandedMode).not.toHaveBeenCalled();
  expect(showToast).not.toHaveBeenCalled();
});

it("waits for saves before using the original trusted exit gesture", async () => {
  let resolve!: () => void;
  const flush = jest.fn(() => new Promise<void>(done => {resolve = done;}));
  const actions = createRedditNativeActions({isActive: () => true, flush, liveSharing: false});
  const leaving = actions.returnToPost(click);
  expect(exitExpandedMode).not.toHaveBeenCalled();
  resolve(); await leaving;
  expect(exitExpandedMode).toHaveBeenCalledWith(click);
  expect(actions.sharing.shareLiveRace).toBeUndefined();
});

it("keeps the game open after a failed save and ignores synthetic exit events", async () => {
  const flush = jest.fn(async () => {throw new Error("offline");});
  const actions = createRedditNativeActions({isActive: () => true, flush, liveSharing: false});
  await actions.returnToPost({type: "click", isTrusted: false} as MouseEvent);
  expect(flush).not.toHaveBeenCalled();
  await actions.returnToPost(click);
  expect(exitExpandedMode).not.toHaveBeenCalled();
  expect(showToast).toHaveBeenCalledTimes(1);
});

it("does not navigate after the owner retires while saving", async () => {
  let active = true, resolve!: () => void;
  const actions = createRedditNativeActions({isActive: () => active,
    flush: () => new Promise<void>(done => {resolve = done;}), liveSharing: false});
  const leaving = actions.returnToPost(click);
  active = false; resolve(); await leaving;
  expect(exitExpandedMode).not.toHaveBeenCalled();
});

it("flushes guest progress before the native login reload and never retries a failed flush implicitly", async () => {
  let resolve!: () => void;
  const actions = createRedditNativeActions({isActive: () => true,
    flush: () => new Promise<void>(done => {resolve = done;}), liveSharing: false});
  const pending = actions.login();
  expect(showLoginPrompt).not.toHaveBeenCalled();
  resolve(); await pending;
  expect(showLoginPrompt).toHaveBeenCalledTimes(1);
  const unavailable = createRedditNativeActions({isActive: () => true,
    flush: async () => {throw new Error("storage-unavailable");}, liveSharing: false});
  await unavailable.login();
  expect(showLoginPrompt).toHaveBeenCalledTimes(1);
});

it.each(["returnToPost", "login", "openTerms", "openPrivacy", "openCommunity"] as const)("retires pending %s when the host collapses without changing visibility", async action => {
  let resolve!: () => void;
  const actions = createRedditNativeActions({isActive: () => true,
    flush: () => new Promise<void>(done => {resolve = done;}), liveSharing: false});
  const pending = action === "returnToPost" ? actions.returnToPost(click) : actions[action]();
  jest.mocked(getWebViewMode).mockReturnValue("inline");
  resolve(); await pending;
  expect(exitExpandedMode).not.toHaveBeenCalled();
  expect(showLoginPrompt).not.toHaveBeenCalled();
  expect(navigateTo).not.toHaveBeenCalled();
  expect(showToast).not.toHaveBeenCalled();
});

it("restricts native navigation to the configured legal pages and current Reddit community", async () => {
  const actions = createRedditNativeActions({isActive: () => true, flush: async () => undefined, liveSharing: false});
  await actions.openTerms(); await actions.openPrivacy(); await actions.openCommunity();
  expect(navigateTo).toHaveBeenNthCalledWith(1, "https://roobsworld.com/riddle-quest/terms");
  expect(navigateTo).toHaveBeenNthCalledWith(2, "https://roobsworld.com/privacy");
  expect(navigateTo).toHaveBeenNthCalledWith(3, "https://www.reddit.com/r/riddle_quest_dev/");
  (context as {subredditName: string}).subredditName = "../attacker";
  expect(actions.communityAvailable).toBe(false);
  await actions.openCommunity();
  expect(navigateTo).toHaveBeenCalledTimes(3);
  (context as {subredditName: string}).subredditName = "riddle_quest_dev";
});
