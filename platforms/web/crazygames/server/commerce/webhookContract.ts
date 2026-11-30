import {createHash, timingSafeEqual} from "node:crypto";
import {z} from "zod";
import type {CrazyGamesCommerceConfiguration} from "./configuration";

const boundedId = z.string().min(1).max(128);
const signedOrderSchema = z.object({
  notification_type: z.enum(["order_paid", "order_canceled"]),
  user: z.object({external_id: boundedId}),
  order: z.object({id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    mode: z.enum(["default", "sandbox"]), currency_type: z.literal("real"), platform: z.literal("xsolla")}),
  items: z.array(z.object({sku: boundedId, type: z.literal("virtual_good"),
    quantity: z.number().int().positive().max(100), is_pre_order: z.literal(false)})).min(1).max(32),
  billing: z.object({notification_type: z.enum(["payment", "refund"]),
    settings: z.object({project_id: z.number().int().positive()}),
    transaction: z.object({id: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
      payment_date: z.string().max(64).optional(), dry_run: z.union([z.literal(0), z.literal(1)]).optional()})}),
});
export type CrazyGamesVerifiedOrder = {
  receiptId: string; orderId: string; transactionId: string; userId: string;
  projectId: number; mode: "default" | "sandbox"; kind: "paid" | "refunded";
  purchasedAtMs: number | null; items: Array<{sku: string; quantity: number}>;
};

export function verifyCrazyGamesWebhook(rawBody: Buffer, authorization: string | undefined, secret: string): unknown {
  if (secret.length < 16 || rawBody.byteLength === 0 || rawBody.byteLength > 128_000 ||
    !authorization || !/^Signature [a-f0-9]{40}$/u.test(authorization)) throw new Error("crazygames-webhook-signature-invalid");
  const actual = Buffer.from(authorization.slice(10), "hex");
  const expected = createHash("sha1").update(rawBody).update(secret, "utf8").digest();
  if (!timingSafeEqual(actual, expected)) throw new Error("crazygames-webhook-signature-invalid");
  return JSON.parse(rawBody.toString("utf8"));
}

export function parseCrazyGamesOrder(body: unknown, config: CrazyGamesCommerceConfiguration): CrazyGamesVerifiedOrder {
  const value = signedOrderSchema.parse(body);
  const kind = value.notification_type === "order_paid" ? "paid" : "refunded";
  const purchasedAtMs = value.billing.transaction.payment_date ? Date.parse(value.billing.transaction.payment_date) : null;
  if (value.billing.settings.project_id !== config.projectId || value.order.mode !== config.mode ||
    value.billing.notification_type !== (kind === "paid" ? "payment" : "refund") ||
    (value.billing.transaction.dry_run === 1) !== (config.mode === "sandbox") ||
    kind === "paid" && (purchasedAtMs === null || !Number.isSafeInteger(purchasedAtMs) || purchasedAtMs <= 0 || purchasedAtMs > Date.now() + 60_000) ||
    new Set(value.items.map(item => item.sku)).size !== value.items.length ||
    value.items.some(item => kind === "paid" && !config.products.some(product => product.sku === item.sku) ||
      config.products.some(product => product.sku === item.sku && product.kind === "durable") && item.quantity !== 1)) {
    throw new Error("crazygames-webhook-order-invalid");
  }
  const orderId = String(value.order.id);
  return {receiptId: createHash("sha256").update(`crazygames-xsolla\0${config.projectId}\0${config.mode}\0${orderId}`).digest("hex"),
    orderId, transactionId: String(value.billing.transaction.id), userId: value.user.external_id,
    projectId: config.projectId, mode: config.mode, kind, purchasedAtMs,
    items: value.items.map(({sku, quantity}) => ({sku, quantity})).sort((a, b) => a.sku.localeCompare(b.sku))};
}
