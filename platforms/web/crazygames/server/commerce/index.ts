import {z} from "zod";
import {HttpsError, type CallableRequest} from "firebase-functions/v2/https";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {browserCallableSecurityOptions} from "../../../../../firebase-functions/src/shared/callableSecurity";
import {onCallWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {validateCallableRequest, validateCallableResponse} from "../../../../../firebase-functions/src/validation/callableValidation";
import {assertCrazyGamesClaims} from "../auth/identity";
import {crazyGamesCommerceStateSchema, crazyGamesConsumptionSchema,
  crazyGamesPrepareResponseSchema, crazyGamesReconcileSchema} from "../../shared/commerce/contracts";
import {claimCrazyGamesReceipt, completeCrazyGamesReceipt, finishCrazyGamesCheckout,
  prepareCrazyGamesCheckout, readCrazyGamesCommerce, reconcileCrazyGamesCheckout} from "./checkouts";
import {idSchema} from "./records";
export {crazyGamesXsollaWebhook} from "./webhook";

const base = z.object({accountGeneration: z.number().int().positive().max(1_000_000)}).strict();
const finished = base.extend({checkoutId: idSchema});
const claim = base.extend({receiptId: idSchema, claimId: z.string().uuid()});
const ok = z.object({ok: z.literal(true)}).strict();
function owner(request: CallableRequest<unknown>, accountGeneration: number) {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in with CrazyGames to use the shop.");
  if (assertCrazyGamesClaims(request.auth.uid, request.auth.token) !== accountGeneration) {
    throw new HttpsError("permission-denied", "CrazyGames account changed.");
  }
  return {uid: request.auth.uid, accountGeneration};
}

function callable<Input extends {accountGeneration: number}, Output>(name: string,
  inputSchema: z.ZodType<Input>, outputSchema: z.ZodType<Output>,
  handler: (account: ReturnType<typeof owner>, input: Input) => Promise<Output>) {
  return onCallWithSentry(name, browserCallableSecurityOptions, async request => {
    const input = validateCallableRequest(inputSchema, request.data, name);
    return validateCallableResponse(outputSchema, await handler(owner(request, input.accountGeneration), input), name);
  });
}

export const getCrazyGamesCommerceConfig = callable("getCrazyGamesCommerceConfig", base, crazyGamesCommerceStateSchema,
  account => readCrazyGamesCommerce(admin.firestore(), account));
export const prepareCrazyGamesPurchase = callable("prepareCrazyGamesPurchase",
  base.extend({sku: z.string().min(1).max(128), requestId: z.string().uuid()}), crazyGamesPrepareResponseSchema,
  (account, input) => prepareCrazyGamesCheckout(admin.firestore(), account, input));
export const reconcileCrazyGamesPurchases = callable("reconcileCrazyGamesPurchases", base, crazyGamesReconcileSchema,
  account => reconcileCrazyGamesCheckout(admin.firestore(), account));
export const cancelCrazyGamesPurchase = callable("cancelCrazyGamesPurchase", finished, ok, async (account, input) => {
  await finishCrazyGamesCheckout(admin.firestore(), account, input.checkoutId, true);
  return {ok: true as const};
});
export const acknowledgeCrazyGamesPurchase = callable("acknowledgeCrazyGamesPurchase", finished, ok, async (account, input) => {
  await finishCrazyGamesCheckout(admin.firestore(), account, input.checkoutId, false);
  return {ok: true as const};
});
export const claimCrazyGamesConsumption = callable("claimCrazyGamesConsumption", claim, crazyGamesConsumptionSchema,
  (account, input) => claimCrazyGamesReceipt(admin.firestore(), account, input.receiptId, input.claimId));
export const completeCrazyGamesConsumption = callable("completeCrazyGamesConsumption", claim.extend({consumed: z.boolean()}), ok,
  async (account, input) => {
    await completeCrazyGamesReceipt(admin.firestore(), account, input);
    return {ok: true as const};
  });
