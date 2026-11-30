import {AsyncLocalStorage} from "node:async_hooks";
import type Stripe from "stripe";
import {webStripeSecretKey, type WebStripeConfig} from "./config";

const deadline = new AsyncLocalStorage<number>();
export const withWebStripeDeadline = <T>(operation: () => Promise<T>): Promise<T> => deadline.run(Date.now() + 85_000, operation);
export async function stripeRequest<T>(operation: () => Promise<T>): Promise<T> {
  if ((deadline.getStore() ?? 0) - Date.now() < 9_000) throw new Error("stripe-deadline");
  return operation();
}
export function webStripeClient(config: WebStripeConfig): Stripe {
  const key = webStripeSecretKey.value();
  if (!new RegExp(`^(?:sk|rk)_${config.livemode ? "live" : "test"}_[A-Za-z0-9]{16,256}$`, "u").test(key)) throw new Error("stripe-not-configured");
  // Keep the large SDK outside the global Functions cold-start graph.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Constructor = require("stripe") as typeof Stripe;
  return new Constructor(key, {apiVersion: "2026-11-18.endive", timeout: 8_000, maxNetworkRetries: 0});
}
export async function verifyWebStripeAccount(stripe: Stripe, config: WebStripeConfig): Promise<void> {
  const account = await stripeRequest(() => stripe.accounts.retrieve(null));
  if (account.id !== config.accountId || account.default_currency !== config.settlementCurrency ||
      account.charges_enabled !== true) throw new Error("stripe-account-mismatch");
}
