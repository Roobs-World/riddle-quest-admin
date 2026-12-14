import {context, exitExpandedMode, getWebViewMode, navigateTo, showLoginPrompt, showShareSheet, showToast} from "@devvit/client";
import {tr} from "../../../../../src/localization/browser/i18n";
import type {ReferralSharingCapability, ReferralShareOutcome} from "../../../../../src/sharing/components/ReferralSharingCapability";
import {encodeRedditShareEntry, type RedditShareEntry} from "./RedditShareEntry";

const TERMS_URL = "https://roobsworld.com/riddle-quest/terms";
const PRIVACY_URL = "https://roobsworld.com/privacy";

export function createRedditNativeActions(options: {isActive: () => boolean; flush: () => Promise<void>; liveSharing: boolean}) {
  let busy = false;
  const available = () => options.isActive() && getWebViewMode() === "expanded";
  const showFailure = () => {
    if (!available()) return;
    try {showToast(tr("RedditPlatform.CONNECT_ERROR"));} catch { /* A retired host cannot display fallback feedback. */ }
  };
  const afterSave = async (action: () => void): Promise<void> => {
    if (!available() || busy) return;
    busy = true;
    try {
      await options.flush();
      if (available()) action();
    } catch {showFailure();} finally {busy = false;}
  };
  const share = async (entry: RedditShareEntry, text = tr("RedditPlatform.TAGLINE")): Promise<ReferralShareOutcome> => {
    if (!available() || busy) return "cancelled";
    busy = true;
    try {
      const data = encodeRedditShareEntry(entry);
      await showShareSheet({title: "Riddle Quest", text: text.slice(0, 2048), data});
      // The SDK confirms dispatch only. It supplies no delivery, acceptance or reward receipt.
      return available() ? "success" : "cancelled";
    } catch {
      showFailure();
      return "error";
    } finally {busy = false;}
  };
  const sharing: ReferralSharingCapability = {
    rewardCoins: 0,
    inviteLabel: tr("VictoryModal.INVITE_FRIEND"),
    raceShareLabel: tr("RaceTo10.CHALLENGE_FRIEND"),
    raceReadyText: tr("RaceTo10.LIVE_FRIEND_WAIT"),
    shareInvite: () => {void share({v: 1, kind: "game"});},
    shareResult: input => {
      const text = Number.isSafeInteger(input.attempts) && input.attempts! > 0 && input.attempts! <= 99
        ? tr("VictoryModal.SHARE_MESSAGE_TEMPLATE", {
          gameType: tr(input.gameMode === "challenge" ? "VictoryModal.SHARE_DAILY_CHALLENGE_LABEL" : "VictoryModal.SHARE_CLASSIC_MODE_LABEL"),
          attempts: input.attempts!,
          attemptLabel: tr(input.attempts === 1 ? "VictoryModal.SHARE_ATTEMPT_SINGULAR" : "VictoryModal.SHARE_ATTEMPT_PLURAL"),
          emojiGrid: typeof input.emojiGrid === "string" && /^[🟩🟨🟥⬛⬜\s]*$/u.test(input.emojiGrid) ? input.emojiGrid.slice(0, 512) : "",
        }) : tr("RedditPlatform.TAGLINE");
      void share({v: 1, kind: "game"}, text);
    },
    shareRace: input => share({v: 1, kind: "live-race", challengeId: input.challengeId}),
    ...(options.liveSharing ? {shareLiveRace: ({challengeId}: {challengeId: string}) =>
      share({v: 1, kind: "live-race", challengeId}, tr("RaceTo10.CHALLENGE_FRIEND"))} : {}),
  };
  return {
    sharing,
    get communityAvailable(): boolean {
      return typeof context.subredditName === "string" && /^[A-Za-z0-9_]{2,21}$/.test(context.subredditName);
    },
    async openCommunity(): Promise<void> {
      const name = context.subredditName;
      if (typeof name !== "string" || !/^[A-Za-z0-9_]{2,21}$/.test(name)) return;
      await afterSave(() => navigateTo(`https://www.reddit.com/r/${name}/`));
    },
    async openTerms(): Promise<void> {
      await afterSave(() => navigateTo(TERMS_URL));
    },
    async openPrivacy(): Promise<void> {
      await afterSave(() => navigateTo(PRIVACY_URL));
    },
    async login(): Promise<void> {
      await afterSave(() => showLoginPrompt());
    },
    async returnToPost(event: MouseEvent): Promise<void> {
      if (!event.isTrusted || event.type !== "click") return;
      await afterSave(() => exitExpandedMode(event));
    },
  };
}

export type RedditNativeActions = ReturnType<typeof createRedditNativeActions>;
