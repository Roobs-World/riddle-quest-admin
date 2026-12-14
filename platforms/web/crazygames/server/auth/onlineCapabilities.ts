import {HttpsError, type CallableRequest} from "firebase-functions/v2/https";
import {z} from "zod";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {browserCallableSecurityOptions} from "../../../../../firebase-functions/src/shared/callableSecurity";
import {onCallWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {validateCallableRequest, validateCallableResponse} from "../../../../../firebase-functions/src/validation/callableValidation";
import {grantAuthoritativeContinue} from "../../../../../firebase-functions/src/gameplay/sessions/singlePlayerSession";
import {SpendCoinsRequestSchema, SpendCoinsResponseSchema} from "../../../../../src/platform/contracts/requestSchemas.js";
import {assertCrazyGamesClaims, readCrazyGamesIdentityForUid} from "./identity";

const EmptyRequest = z.object({}).strict();
const Configuration = z.object({rewardedContinueEnabled: z.boolean(), presenceEnabled: z.literal(true)}).strict();
const ContinueRequest = SpendCoinsRequestSchema.omit({reason: true, amount: true});
const rewardedContinueEnabled = () => process.env.CRAZYGAMES_REWARDED_CONTINUE_ENABLED === "true";

async function requireCurrentIdentity(request: CallableRequest<unknown>): Promise<string> {
  if (!request.auth) throw new HttpsError("unauthenticated", "CrazyGames authentication is required.");
  const generation = assertCrazyGamesClaims(request.auth.uid, request.auth.token);
  const db = admin.firestore();
  await db.runTransaction(transaction => readCrazyGamesIdentityForUid(transaction, db, request.auth!.uid, generation));
  return request.auth.uid;
}

export const getCrazyGamesClientConfiguration = onCallWithSentry("getCrazyGamesClientConfiguration", browserCallableSecurityOptions,
  async (request: CallableRequest<unknown>) => {
    validateCallableRequest(EmptyRequest, request.data, "getCrazyGamesClientConfiguration");
    await requireCurrentIdentity(request);
    return validateCallableResponse(Configuration, {rewardedContinueEnabled: rewardedContinueEnabled(), presenceEnabled: true}, "getCrazyGamesClientConfiguration");
  });

/** SDK completion is an unverified opportunity claim, never impression proof or a coin grant. */
export const grantCrazyGamesRewardedContinue = onCallWithSentry("grantCrazyGamesRewardedContinue", browserCallableSecurityOptions,
  async (request: CallableRequest<unknown>) => {
    if (!rewardedContinueEnabled()) throw new HttpsError("unavailable", "Rewarded continuation is unavailable.");
    const userId = await requireCurrentIdentity(request);
    const {gameMode, riddleId, requestId, sessionToken} = validateCallableRequest(ContinueRequest, request.data, "grantCrazyGamesRewardedContinue");
    const newCoins = await grantAuthoritativeContinue(userId, gameMode, riddleId, requestId, sessionToken, "crazygames-rewarded");
    return validateCallableResponse(SpendCoinsResponseSchema, {newCoins}, "grantCrazyGamesRewardedContinue");
  });
