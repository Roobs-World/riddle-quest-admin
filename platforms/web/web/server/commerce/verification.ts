import type Stripe from "stripe";
import {stripeRequest} from "./client";
import {orderProduct, type WebStripeOrder} from "./orders";
import type {WebStripeConfig, WebStripeProduct} from "./config";

export const stripeObjectId = (value: string | {id: string} | null | undefined): string | null => typeof value === "string" ? value : value?.id ?? null;
export const minorUnits = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > 99_999_999) throw new Error("stripe-amount-invalid");
  return value;
};
export function verifyWebPrice(price: Stripe.Price, order: WebStripeOrder): void {
  verifyConfiguredWebPrice(price, order.config, orderProduct(order));
}
export function verifyConfiguredWebPrice(price: Stripe.Price, config: WebStripeConfig, product: WebStripeProduct): void {
  if (price.id !== product.priceId || stripeObjectId(price.product) !== product.productId || price.livemode !== config.livemode ||
      price.currency !== product.currency || price.unit_amount !== product.unitAmount || price.type !== "one_time" ||
      price.tax_behavior !== product.taxBehavior || price.billing_scheme !== "per_unit" || price.transform_quantity || price.custom_unit_amount) {
    throw new Error("stripe-price-mismatch");
  }
}
function verifyMetadata(metadata: Stripe.Metadata | null, order: WebStripeOrder): void {
  if (metadata?.provider !== "web" || metadata.orderId !== order.orderId || metadata.uid !== order.uid ||
      metadata.generation !== String(order.generation)) throw new Error("stripe-owner-mismatch");
}
export type VerifiedWebSettlement = {sessionId: string; paymentIntentId: string | null;
  status: "pending" | "paid" | "expired"; grossAmount: number; reversedAmount: number; entitledCoins: number};

/** Every monetary input is fetched under the order lease, not read from a webhook snapshot. */
export async function verifyWebSettlement(stripe: Stripe, order: WebStripeOrder, sessionId: string): Promise<VerifiedWebSettlement> {
  const session = await stripeRequest(() => stripe.checkout.sessions.retrieve(sessionId, {expand: ["line_items.data.price.product"]}));
  const product = orderProduct(order);
  if (order.sessionId && order.sessionId !== session.id || session.mode !== "payment" || session.ui_mode !== "hosted_page" ||
      session.livemode !== order.config.livemode || session.client_reference_id !== order.uid || session.currency !== product.currency ||
      session.subscription || session.adaptive_pricing?.enabled || session.managed_payments?.enabled || session.recovered_from ||
      session.line_items?.has_more || session.line_items?.data.length !== 1) throw new Error("stripe-session-mismatch");
  verifyMetadata(session.metadata, order);
  const item = session.line_items.data[0];
  if (!item.price || item.quantity !== 1 || item.currency !== product.currency || item.amount_subtotal !== product.unitAmount ||
      item.amount_discount !== 0 || session.amount_subtotal !== product.unitAmount || session.total_details?.amount_discount !== 0 ||
      session.total_details.amount_shipping !== 0 || session.automatic_tax?.enabled !== (order.config.taxPolicy === "automatic")) {
    throw new Error("stripe-line-item-mismatch");
  }
  verifyWebPrice(item.price, order);
  const grossAmount = minorUnits(session.amount_total), tax = minorUnits(session.total_details.amount_tax);
  if (item.amount_total !== grossAmount || item.amount_tax !== tax ||
      grossAmount !== product.unitAmount + (product.taxBehavior === "exclusive" ? tax : 0) ||
      order.config.taxPolicy === "merchant-confirmed-no-tax" && tax !== 0) throw new Error("stripe-total-mismatch");
  const intentId = stripeObjectId(session.payment_intent);
  if (order.paymentIntentId && order.paymentIntentId !== intentId) throw new Error("stripe-payment-mismatch");
  if (session.payment_status !== "paid") {
    if (order.appliedCoins > 0 || session.payment_status === "no_payment_required") throw new Error("stripe-payment-mismatch");
    return {sessionId: session.id, paymentIntentId: intentId, status: session.status === "expired" ? "expired" : "pending",
      grossAmount, reversedAmount: 0, entitledCoins: 0};
  }
  if (session.status !== "complete" || !intentId || order.config.taxPolicy === "automatic" && session.automatic_tax.status !== "complete") {
    throw new Error("stripe-payment-incomplete");
  }
  const intent = await stripeRequest(() => stripe.paymentIntents.retrieve(intentId, {expand: ["latest_charge.balance_transaction"]}));
  verifyMetadata(intent.metadata, order);
  if (intent.status !== "succeeded" || intent.currency !== product.currency || intent.livemode !== order.config.livemode ||
      intent.amount !== grossAmount || intent.amount_received !== grossAmount || intent.application_fee_amount || intent.transfer_data || intent.on_behalf_of) {
    throw new Error("stripe-payment-mismatch");
  }
  const charge = intent.latest_charge;
  if (!charge || typeof charge === "string" || !charge.paid || !charge.captured || charge.status !== "succeeded" ||
      stripeObjectId(charge.payment_intent) !== intent.id || charge.amount !== grossAmount || charge.amount_captured !== grossAmount ||
      charge.currency !== product.currency || charge.livemode !== order.config.livemode || charge.application_fee_amount || charge.transfer_data ||
      !charge.balance_transaction || typeof charge.balance_transaction === "string" || charge.balance_transaction.currency !== product.currency ||
      charge.balance_transaction.amount !== grossAmount) throw new Error("stripe-charge-or-settlement-mismatch");
  const [refunds, disputes] = await Promise.all([
    stripeRequest(() => stripe.refunds.list({charge: charge.id, limit: 100})),
    stripeRequest(() => stripe.disputes.list({charge: charge.id, limit: 100})),
  ]);
  if (refunds.has_more || disputes.has_more) throw new Error("stripe-financial-history-review-required");
  let refunded = 0, disputed = 0;
  for (const refund of refunds.data) {
    if (stripeObjectId(refund.charge) !== charge.id || refund.currency !== product.currency) throw new Error("stripe-refund-mismatch");
    if (refund.status === "succeeded") refunded += minorUnits(refund.amount);
  }
  for (const dispute of disputes.data) {
    if (stripeObjectId(dispute.charge) !== charge.id || dispute.currency !== product.currency || dispute.livemode !== order.config.livemode ||
        dispute.balance_transactions.length > 100) throw new Error("stripe-dispute-mismatch");
    let netWithdrawal = 0;
    for (const balance of dispute.balance_transactions) {
      if (balance.currency !== product.currency || !Number.isSafeInteger(balance.amount) || Math.abs(balance.amount) > 99_999_999) {
        throw new Error("stripe-dispute-settlement-review-required");
      }
      // Gross movements exclude fees; reinstatements undo withdrawals, including partially won/lost disputes.
      netWithdrawal -= balance.amount;
    }
    disputed += Math.max(0, netWithdrawal);
  }
  const reversedAmount = Math.min(grossAmount, minorUnits(refunded) + minorUnits(disputed));
  if (grossAmount === 0) throw new Error("stripe-zero-payment");
  const revokedCoins = Number((BigInt(product.coins) * BigInt(reversedAmount) + BigInt(grossAmount) - 1n) / BigInt(grossAmount));
  return {sessionId: session.id, paymentIntentId: intent.id, status: "paid", grossAmount, reversedAmount,
    entitledCoins: product.coins - revokedCoins};
}
