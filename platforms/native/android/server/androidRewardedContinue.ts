import {HttpsError, type CallableRequest} from "firebase-functions/v2/https";
import type {Firestore} from "firebase-admin/firestore";
import {z} from "zod";
import {admin} from "../../../../firebase-functions/src/shared/firebaseAdmin";
import {gameplayInteractiveCallableOptions} from "../../../../firebase-functions/src/shared/gameplayCallableOptions";
import {onCallWithSentry, onRequestWithSentry} from "../../../../firebase-functions/src/shared/sentryHandlers";
import {validateCallableRequest} from "../../../../firebase-functions/src/validation/callableValidation";
import {grantAuthoritativeContinue} from "../../../../firebase-functions/src/gameplay/sessions/singlePlayerSession";
import {isAndroidAccountProvider} from "./androidUser";
import {
  REWARD_NONCE_PATTERN,
  REWARD_VERIFICATIONS,
  checkRewardCallback,
  configuredRewardedUnits,
  createVerifierKeySource,
  recordRewardVerification,
  sha256,
  splitSignedQuery,
} from "./admobRewardVerification";

const verifierKeys = createVerifierKeySource();

/**
 * Google's AdMob server-side-verification callback. Set this function's URL as the
 * rewarded ad unit's SSV callback in the AdMob console. Unsigned or forged requests get 400;
 * signed callbacks for other units (such as the console's test) get 200 without a record.
 */
export const admobRewardedVerification = onRequestWithSentry(
  "admobRewardedVerification",
  {region: "europe-west1", minInstances: 0, timeoutSeconds: 30, cors: false, invoker: "public"},
  async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    if (request.method !== "GET") {response.status(405).send("method-not-allowed"); return;}
    const url = request.originalUrl ?? request.url ?? "";
    const rawQuery = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
    const keys = await verifierKeys(splitSignedQuery(rawQuery)?.keyId);
    const now = Date.now();
    const callback = checkRewardCallback(rawQuery, keys, configuredRewardedUnits(), now);
    if (callback.kind === "invalid") {response.status(400).send("invalid-signature"); return;}
    if (callback.kind === "reward") await recordRewardVerification(admin.firestore(), callback, now);
    response.status(200).send(callback.kind === "reward" ? "recorded" : "ignored");
  },
);

const ClaimSchema = z.object({
  gameMode: z.enum(["classic", "challenge"]),
  riddleId: z.string().min(1).max(256),
  sessionToken: z.string().min(20).max(128),
  verificationNonce: z.string().regex(REWARD_NONCE_PATTERN),
  expectedOwnerId: z.string().min(1).max(128),
}).strict();
type Claim = z.infer<typeof ClaimSchema>;
export type RewardedClaimStatus = "granted" | "pending" | "rejected";

/**
 * Binds a Google-verified nonce to exactly one player and riddle session. A nonce bound
 * elsewhere is rejected, so one watched video can never fund two continues.
 */
export async function bindRewardVerification(firestore: Firestore, uid: string, claim: Claim): Promise<RewardedClaimStatus | "bound"> {
  const reference = firestore.collection(REWARD_VERIFICATIONS).doc(sha256(claim.verificationNonce));
  const binding = sha256(JSON.stringify([uid, claim.gameMode, claim.riddleId, claim.sessionToken]));
  return firestore.runTransaction(async transaction => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) return "pending";
    const existing = snapshot.data()?.bindingHash;
    if (existing !== undefined && existing !== binding) return "rejected";
    if (existing === undefined) transaction.update(reference, {bindingHash: binding});
    return "bound";
  });
}

/** Grants the one extra attempt after Google verified the rewarded video the player chose to watch. */
export const claimAndroidRewardedContinue = onCallWithSentry(
  "claimAndroidRewardedContinue",
  gameplayInteractiveCallableOptions,
  async (request: CallableRequest<unknown>): Promise<{status: RewardedClaimStatus}> => {
    if (!request.auth) throw new HttpsError("unauthenticated", "Authentication required.");
    if (!isAndroidAccountProvider(request.auth.token.firebase?.sign_in_provider)) throw new HttpsError("permission-denied", "Android account required.");
    const claim = validateCallableRequest(ClaimSchema, request.data, "claimAndroidRewardedContinue");
    if (claim.expectedOwnerId !== request.auth.uid) throw new HttpsError("permission-denied", "Android account changed.");
    if (configuredRewardedUnits().size === 0) return {status: "rejected"};
    const bound = await bindRewardVerification(admin.firestore(), request.auth.uid, claim);
    if (bound !== "bound") return {status: bound};
    try {
      // The nonce doubles as the idempotency key, so retries never grant twice.
      await grantAuthoritativeContinue(request.auth.uid, claim.gameMode, claim.riddleId, claim.verificationNonce, claim.sessionToken, "admob-rewarded");
      return {status: "granted"};
    } catch (error) {
      if (error instanceof HttpsError && (error.code === "failed-precondition" || error.code === "not-found")) return {status: "rejected"};
      throw error;
    }
  },
);
