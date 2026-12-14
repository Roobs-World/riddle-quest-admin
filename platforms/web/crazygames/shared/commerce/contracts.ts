import {z} from "zod";

export const crazyGamesProductSchema = z.object({
  sku: z.string().min(1).max(128), itemId: z.string().min(1).max(128),
  kind: z.enum(["consumable", "durable"]), coins: z.number().int().min(0).max(1_000_000),
  entitlement: z.enum(["none", "remove_interstitial_ads"]),
}).strict();
export type CrazyGamesProduct = z.infer<typeof crazyGamesProductSchema>;
export const crazyGamesCheckoutSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{64}$/u), sku: z.string().min(1).max(128),
  notBeforeMs: z.number().int().positive(), state: z.enum(["pending", "confirmed", "ambiguous"]),
  receiptId: z.string().regex(/^[a-f0-9]{64}$/u).nullable(),
}).strict();
export type CrazyGamesCheckout = z.infer<typeof crazyGamesCheckoutSchema>;
export const crazyGamesCommerceStateSchema = z.object({
  enabled: z.boolean(), sandbox: z.boolean(), products: z.array(crazyGamesProductSchema).max(32),
  coins: z.number().int().nonnegative(), removeInterstitialAds: z.boolean(),
  checkout: crazyGamesCheckoutSchema.nullable(),
}).strict();
export type CrazyGamesCommerceState = z.infer<typeof crazyGamesCommerceStateSchema>;
export const crazyGamesPrepareResponseSchema = z.object({
  checkout: crazyGamesCheckoutSchema, mayOpenPayment: z.boolean(),
}).strict();
export const crazyGamesReceiptSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{64}$/u), sku: z.string().min(1).max(128),
  quantity: z.number().int().positive().max(100), kind: z.enum(["consumable", "durable"]),
  coinsAwarded: z.number().int().nonnegative(),
}).strict();
export const crazyGamesReconcileSchema = z.object({
  state: crazyGamesCommerceStateSchema, receipts: z.array(crazyGamesReceiptSchema).max(100),
}).strict();
export type CrazyGamesReconcile = z.infer<typeof crazyGamesReconcileSchema>;
export const crazyGamesConsumptionSchema = z.object({
  claimed: z.boolean(), sku: z.string().min(1).max(128), quantity: z.number().int().min(1).max(100),
}).strict();

export type CrazyGamesStore = Readonly<{
  isAvailable: boolean;
  getCatalogItems(input?: {limit?: number; offset?: number}): Promise<unknown>;
  getPlayerInventory(input?: {limit?: number; offset?: number}): Promise<unknown>;
  buyItem(itemId: string): Promise<{itemId: string}>;
  consumeItem(sku: string, quantity: number): Promise<void>;
  setSandbox(enabled: boolean): void;
}>;
export type CrazyGamesStoreHost = Readonly<{
  environment: "local" | "crazygames" | "disabled";
  store?: CrazyGamesStore;
}>;
