import {createHash} from "node:crypto";
import type {WebStripeConfig, WebStripeProduct} from "./config";

/** Comparison to this server-derived fingerprint binds every displayed economic term; it is not a bearer authorization. */
export function webQuoteFingerprint(config: WebStripeConfig, product: WebStripeProduct, debtCoins: number): string {
  if (!Number.isSafeInteger(debtCoins) || debtCoins < 0 || debtCoins > product.coins) throw new Error("stripe-quote-invalid");
  return createHash("sha256").update(JSON.stringify({schemaVersion: 1, provider: "web", accountId: config.accountId,
    livemode: config.livemode, origin: config.origin, settlementCurrency: config.settlementCurrency,
    productId: product.id, stripeProductId: product.productId, priceId: product.priceId,
    currency: product.currency, unitAmount: product.unitAmount, grossCoins: product.coins,
    debtCoins, netCoins: product.coins - debtCoins, taxPolicy: config.taxPolicy, taxBehavior: product.taxBehavior})).digest("hex");
}
