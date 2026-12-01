import type Stripe from "stripe";
import {z} from "zod";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {readActiveWebIdentity} from "../auth/identity";
import {webStripeConfig} from "./config";
import {stripeRequest, verifyWebStripeAccount, webStripeClient} from "./client";
import {assertWebOrderLease, orderProduct, orderRef, reserveWebOrder, webOrderSchema, withWebOrderLease, type WebStripeOrder} from "./orders";
import {verifyWebPrice, verifyWebSettlement} from "./verification";
import {applyWebSettlement} from "./ledger";

const checkoutUrl = (value: string | null): string | null => {
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com" || url.username || url.password || url.port) throw new Error("stripe-checkout-url-invalid");
  return value;
};
function checkoutParameters(order: WebStripeOrder): Stripe.Checkout.SessionCreateParams {
  const product = orderProduct(order);
  const metadata = {provider: "web", orderId: order.orderId, uid: order.uid, generation: String(order.generation)};
  return {mode: "payment", ui_mode: "hosted_page", client_reference_id: order.uid, currency: product.currency,
    line_items: [{price: product.priceId, quantity: 1}], allowed_payment_method_types: ["card"],
    // The game is the merchant of record and verifies its own tax and settlement; account-level Managed Payments
    // (Stripe as merchant of record) is disabled for these sessions only and stays unchanged for other products.
    managed_payments: {enabled: false},
    payment_intent_data: {metadata}, metadata, allow_promotion_codes: false, adaptive_pricing: {enabled: false},
    automatic_tax: {enabled: order.config.taxPolicy === "automatic"},
    success_url: `${order.config.origin}/?checkout_order=${order.orderId}`, cancel_url: `${order.config.origin}/?checkout_order=${order.orderId}`,
    expires_at: Math.floor(order.createdAtMs / 1000) + 24 * 3600};
}
async function recoverAmbiguousWebSession(stripe: Stripe, order: WebStripeOrder): Promise<string> {
  if (Date.now() - order.createdAtMs <= 23 * 3_600_000) {
    const session = await stripeRequest(() => stripe.checkout.sessions.create(checkoutParameters(order), {idempotencyKey: `web-checkout-${order.orderId}`}));
    return session.id;
  }
  // After Stripe's idempotency window, read a bounded complete history instead of issuing another creation.
  let cursor: string | undefined, found: string | undefined;
  for (let page = 0; page < 5; page++) {
    const rows = await stripeRequest(() => stripe.checkout.sessions.list({limit: 100, ...(cursor ? {starting_after: cursor} : {}),
      created: {gte: Math.floor(order.createdAtMs / 1000) - 1, lte: Math.floor(order.createdAtMs / 1000) + 24 * 3600}}));
    for (const session of rows.data) if (session.metadata?.provider === "web" && session.metadata.orderId === order.orderId) {
      if (found && found !== session.id) throw new Error("stripe-session-recovery-conflict");
      found = session.id;
    }
    if (!rows.has_more) {
      if (!found) throw new Error("stripe-creation-recovery-required");
      return found;
    }
    cursor = rows.data.at(-1)?.id;
    if (!cursor) break;
  }
  throw new Error("stripe-creation-history-review-required");
}
export async function createWebCheckout(uid: string, generation: number, productId: string, attemptId: string, quoteFingerprint: string) {
  const reserved = await reserveWebOrder(uid, generation, productId, attemptId, quoteFingerprint, webStripeConfig());
  return withWebOrderLease(reserved.orderId, async (order, leaseId) => {
    const stripe = webStripeClient(order.config);
    await verifyWebStripeAccount(stripe, order.config);
    if (order.status !== "pending") return {orderId: order.orderId, url: null};
    let session: Stripe.Checkout.Session;
    if (order.sessionId) session = await stripeRequest(() => stripe.checkout.sessions.retrieve(order.sessionId!));
    else {
      // Stripe may prune idempotency keys after 24 hours. An ambiguous older creation is never reissued.
      if (Date.now() - order.createdAtMs > 23 * 3_600_000) throw new Error("stripe-creation-recovery-required");
      const product = orderProduct(order);
      const price = await stripeRequest(() => stripe.prices.retrieve(product.priceId));
      verifyWebPrice(price, order);
      if (!price.active) throw new Error("stripe-price-unavailable");
      await admin.firestore().runTransaction(async transaction => {
        await readActiveWebIdentity(transaction, admin.firestore(), uid, generation);
        const current = webOrderSchema.parse((await transaction.get(orderRef(order.orderId))).data());
        assertWebOrderLease(current, leaseId);
        transaction.update(orderRef(order.orderId), {creationStartedAtMs: current.creationStartedAtMs ?? Date.now()});
      });
      session = await stripeRequest(() => stripe.checkout.sessions.create(checkoutParameters(order), {idempotencyKey: `web-checkout-${order.orderId}`}));
    }
    const db = admin.firestore();
    await db.runTransaction(async transaction => {
      await readActiveWebIdentity(transaction, db, uid, generation);
      const current = webOrderSchema.parse((await transaction.get(orderRef(order.orderId))).data());
      assertWebOrderLease(current, leaseId);
      if (current.sessionId && current.sessionId !== session.id) throw new Error("stripe-session-conflict");
      transaction.update(orderRef(order.orderId), {sessionId: session.id});
    });
    return {orderId: order.orderId, url: checkoutUrl(session.url)};
  });
}

/** The hint only locates an existing server order; validation binds the fetched receipt in full. */
export async function reconcileWebOrder(id: string, owner?: {uid: string; generation: number}, sessionHint?: string) {
  return withWebOrderLease(id, async (order, leaseId) => {
    if (owner && (order.uid !== owner.uid || order.generation !== owner.generation)) throw new Error("stripe-owner-mismatch");
    const stripe = webStripeClient(order.config);
    await verifyWebStripeAccount(stripe, order.config);
    let sessionId = order.sessionId ?? sessionHint;
    if (!sessionId && owner && order.creationStartedAtMs && order.status === "pending") {
      await admin.firestore().runTransaction(transaction => readActiveWebIdentity(transaction, admin.firestore(), owner.uid, owner.generation));
      sessionId = await recoverAmbiguousWebSession(stripe, order);
    }
    if (!sessionId || !/^cs_(test_|live_)?[A-Za-z0-9]{6,250}$/u.test(sessionId)) throw new Error("stripe-session-not-yet-created");
    const verified = await verifyWebSettlement(stripe, order, sessionId);
    return applyWebSettlement(id, leaseId, verified);
  });
}

export async function resolveWebStripeEventOrder(stripe: Stripe, raw: unknown): Promise<{order: WebStripeOrder; sessionId?: string} | null> {
  const object = z.object({object: z.string(), id: z.string(), metadata: z.record(z.string(), z.string()).nullable().optional(),
    payment_intent: z.union([z.string(), z.object({id: z.string()})]).nullable().optional()}).passthrough().parse(raw);
  let metadata: Stripe.Metadata | null, sessionId: string | undefined;
  if (object.object === "checkout.session") {metadata = object.metadata ?? null; sessionId = object.id;}
  else {
    let intentId: string | null = null;
    if (object.object === "payment_intent") intentId = object.id;
    if (object.object === "charge" || object.object === "refund" || object.object === "dispute") {
      intentId = typeof object.payment_intent === "string" ? object.payment_intent : object.payment_intent?.id ?? null;
    }
    if (!intentId) return null;
    const intent = await stripeRequest(() => stripe.paymentIntents.retrieve(intentId!));
    metadata = intent.metadata;
    if (metadata.provider !== "web") return null;
    const sessions = await stripeRequest(() => stripe.checkout.sessions.list({payment_intent: intentId!, limit: 2}));
    if (sessions.has_more || sessions.data.length !== 1) throw new Error("stripe-session-recovery-conflict");
    sessionId = sessions.data[0].id;
  }
  if (metadata?.provider !== "web") return null;
  const order = webOrderSchema.parse((await orderRef(metadata.orderId).get()).data());
  if (metadata.uid !== order.uid || metadata.generation !== String(order.generation)) throw new Error("stripe-owner-mismatch");
  return {order, sessionId};
}
