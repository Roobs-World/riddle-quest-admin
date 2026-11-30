import {z} from "zod";
import {auth, firebaseFunctions} from "../../../../../src/platform/firebase/browserClient";
import {encryptedHttpsCallable} from "../../../../../src/platform/firebase/encryptedCallable";
import {crazyGamesCommerceStateSchema, crazyGamesConsumptionSchema,
  crazyGamesPrepareResponseSchema, crazyGamesReconcileSchema} from "../../shared/commerce/contracts";

const ok = z.object({ok: z.literal(true)}).strict();
export function crazyGamesCommerceBackend(uid: string, accountGeneration: number, assertCurrent: () => void) {
  async function call<Output>(name: string, input: Record<string, unknown>, schema: z.ZodType<Output>): Promise<Output> {
    assertCurrent();
    if (auth.currentUser?.uid !== uid) throw new Error("CrazyGames account changed.");
    const result = await encryptedHttpsCallable(firebaseFunctions, name)({accountGeneration, ...input});
    assertCurrent();
    if (auth.currentUser?.uid !== uid) throw new Error("CrazyGames account changed.");
    return schema.parse(result.data);
  }
  return {
    configuration: () => call("getCrazyGamesCommerceConfig", {}, crazyGamesCommerceStateSchema),
    prepare: (sku: string, requestId: string) => call("prepareCrazyGamesPurchase", {sku, requestId}, crazyGamesPrepareResponseSchema),
    reconcile: () => call("reconcileCrazyGamesPurchases", {}, crazyGamesReconcileSchema),
    cancel: (checkoutId: string) => call("cancelCrazyGamesPurchase", {checkoutId}, ok),
    acknowledge: (checkoutId: string) => call("acknowledgeCrazyGamesPurchase", {checkoutId}, ok),
    claim: (receiptId: string, claimId: string) => call("claimCrazyGamesConsumption", {receiptId, claimId}, crazyGamesConsumptionSchema),
    complete: (receiptId: string, claimId: string, consumed: boolean) =>
      call("completeCrazyGamesConsumption", {receiptId, claimId, consumed}, ok),
  };
}
