import {defineSecret} from "firebase-functions/params";
import {z} from "zod";
import {webAuthConfig} from "../auth/config";

export const webStripeSecretKey = defineSecret("WEB_STRIPE_SECRET_KEY");
export const webStripeWebhookSecret = defineSecret("WEB_STRIPE_WEBHOOK_SECRET");
const product = z.object({id: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/u),
  priceId: z.string().regex(/^price_[A-Za-z0-9]{6,120}$/u), productId: z.string().regex(/^prod_[A-Za-z0-9]{6,120}$/u),
  currency: z.enum(["gbp", "usd", "eur", "jpy"]), unitAmount: z.number().int().min(1).max(99_999_999),
  coins: z.number().int().min(1).max(1_000_000), taxBehavior: z.enum(["inclusive", "exclusive"])}).strict();
export const webStripeConfigSchema = z.object({enabled: z.literal(true), accountId: z.string().regex(/^acct_[A-Za-z0-9]{6,120}$/u),
  livemode: z.boolean(), origin: z.string().url(), settlementCurrency: z.string().regex(/^[a-z]{3}$/u),
  taxPolicy: z.enum(["automatic", "merchant-confirmed-no-tax"]), products: z.array(product).min(1).max(12)}).strict();
export type WebStripeProduct = z.infer<typeof product>;
export type WebStripeConfig = z.infer<typeof webStripeConfigSchema>;
export function webStripeConfig(): WebStripeConfig {
  const raw = process.env.WEB_STRIPE_CONFIG ?? "";
  if (Buffer.byteLength(raw) > 16_384) throw new Error("stripe-not-configured");
  const config = webStripeConfigSchema.parse(JSON.parse(raw));
  if (!webAuthConfig().origins.has(config.origin) || new Set(config.products.map(item => item.id)).size !== config.products.length ||
      new Set(config.products.map(item => item.priceId)).size !== config.products.length ||
      config.products.some(item => item.currency !== config.settlementCurrency)) throw new Error("stripe-not-configured");
  return config;
}
