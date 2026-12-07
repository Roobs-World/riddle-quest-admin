import type {RewardedShowResult} from "./adContracts";

/** Riddle the player asked to continue; the server re-checks every field. */
export type RewardedContinueInput = Readonly<{gameMode: "classic" | "challenge"; riddleId: string; sessionToken: string}>;
/** Server answer for one claim: Google's signed callback may still be in flight. */
export type RewardedClaimResult = Readonly<{status: "granted"} | {status: "pending"} | {status: "rejected"}>;
/** What the screen should do next. */
export type RewardedContinueResult = "granted" | "cancelled" | "unavailable" | "pending";

type Options = Readonly<{
  /** Player-requested rewarded video; the native layer returns the verification nonce it sent to Google. */
  showRewarded(): Promise<RewardedShowResult | {outcome: "unavailable"; nonce: null}>;
  /** Server claim bound to the authenticated account and this riddle session. */
  claim(input: RewardedContinueInput & {verificationNonce: string}): Promise<RewardedClaimResult>;
  /** Whether the originating account and screen still own the action. */
  isActive(): boolean;
  /** Waits between claims while Google's callback arrives; injectable for tests. */
  wait?: (ms: number) => Promise<void>;
}>;

/** Google usually delivers the signed callback within seconds; give it about 15 seconds before asking the player to retry. */
export const REWARDED_CLAIM_DELAYS_MS = Object.freeze([1000, 2000, 3000, 4000, 5000]);

/**
 * Sequences one player-requested rewarded video before a server-verified continue.
 * A watched video is kept (by nonce) for its riddle, so a network failure never makes
 * the player watch again; a different riddle discards it.
 */
export function createAndroidRewardedContinue({showRewarded, claim, isActive, wait = ms => new Promise(resolve => setTimeout(resolve, ms))}: Options) {
  let pending: {binding: string; nonce: string} | undefined;
  let busy = false;
  return {
    /** True when a watched video for this riddle is still waiting to be claimed. */
    hasPendingReward: (input: RewardedContinueInput) => pending?.binding === JSON.stringify([input.gameMode, input.riddleId, input.sessionToken]),
    async request(input: RewardedContinueInput): Promise<RewardedContinueResult> {
      if (busy || !isActive()) return "unavailable";
      busy = true;
      try {
        const binding = JSON.stringify([input.gameMode, input.riddleId, input.sessionToken]);
        if (pending?.binding !== binding) {
          pending = undefined;
          const shown = await showRewarded();
          if (shown.outcome === "dismissed") return "cancelled";
          if (shown.outcome !== "earned" || !shown.nonce) return "unavailable";
          pending = {binding, nonce: shown.nonce};
        }
        const reward = pending;
        for (let attempt = 0; attempt <= REWARDED_CLAIM_DELAYS_MS.length; attempt += 1) {
          if (!isActive()) return "unavailable";
          let result: RewardedClaimResult | null = null;
          try {result = await claim({...input, verificationNonce: reward.nonce});} catch {result = null;}
          if (result?.status === "granted") {pending = undefined; return isActive() ? "granted" : "unavailable";}
          if (result?.status === "rejected") {pending = undefined; return "unavailable";}
          if (attempt < REWARDED_CLAIM_DELAYS_MS.length) await wait(REWARDED_CLAIM_DELAYS_MS[attempt]);
        }
        return "pending";
      } finally {
        busy = false;
      }
    },
  };
}
export type AndroidRewardedContinue = ReturnType<typeof createAndroidRewardedContinue>;
