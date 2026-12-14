import {HttpsError} from "firebase-functions/v2/https";
import {z} from "zod";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {onCallWithSentry, onRequestWithSentry} from "../../../../../firebase-functions/src/shared/sentryHandlers";
import {browserCallableSecurityOptions} from "../../../../../firebase-functions/src/shared/callableSecurity";
import {assertWebClaims, readActiveWebIdentity} from "../auth/identity";
import {webStripeConfig, webStripeSecretKey, webStripeWebhookSecret} from "./config";
import {stripeRequest, verifyWebStripeAccount, webStripeClient, withWebStripeDeadline} from "./client";
import {verifyConfiguredWebPrice} from "./verification";
import {createWebCheckout, reconcileWebOrder, resolveWebStripeEventOrder} from "./service";
import {WEB_STRIPE_ORDERS, orderProduct, webOrderSchema} from "./orders";
import {safeCoins, webFinancialAccount} from "./accountLedger";
import {webQuoteFingerprint} from "./quote";

const options = {...browserCallableSecurityOptions, timeoutSeconds: 120, secrets: [webStripeSecretKey]};
// Remote payment work uses expiring fenced order leases and transactional generation/guard checks.
// A killed Stripe request must not leave a permanent canonical operation lease that blocks deletion.
const boundary = {skipJestAccountOperationLease: true};
async function sanitized<T>(operation: () => Promise<T>): Promise<T> {
  try {return await withWebStripeDeadline(operation);}
  catch {throw new HttpsError("unavailable", "Payments are temporarily unavailable. Retry from the same account.");}
}
export const getWebStripeCatalog = onCallWithSentry("getWebStripeCatalog", options, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const generation = assertWebClaims(request.auth.uid, request.auth.token);
  return sanitized(async () => {
    const db = admin.firestore();
    const {debt, pending} = await db.runTransaction(async transaction => {
      const identity = await readActiveWebIdentity(transaction, db, request.auth!.uid, generation);
      const account = await transaction.get(webFinancialAccount(identity.identityId));
      const rows = await transaction.get(db.collection(WEB_STRIPE_ORDERS).where("uid", "==", identity.uid).where("status", "==", "pending").limit(20));
      return {debt: account.exists ? safeCoins(account.data()?.coinDebt) : 0, pending: rows.docs.map(row => webOrderSchema.parse(row.data()))};
    });
    const config = webStripeConfig();
    const stripe = webStripeClient(config);
    await verifyWebStripeAccount(stripe, config);
    const products = await Promise.all(config.products.map(async configured => {
      const accepted = pending.find(order => order.productId === configured.id && order.generation === generation);
      if (accepted && (accepted.config.accountId !== config.accountId || accepted.config.livemode !== config.livemode)) throw new Error("stripe-pending-account-conflict");
      const product = accepted ? orderProduct(accepted) : configured;
      const price = await stripeRequest(() => stripe.prices.retrieve(product.priceId));
      verifyConfiguredWebPrice(price, accepted?.config ?? config, product);
      if (!price.active && !accepted?.sessionId) throw new Error("stripe-price-unavailable");
      const quotedDebtCoins = accepted?.quotedDebtCoins ?? Math.min(debt, product.coins);
      return {productId: product.id, coins: product.coins, quotedDebtCoins, netCoins: product.coins - quotedDebtCoins,
        quoteFingerprint: accepted?.quoteFingerprint ?? webQuoteFingerprint(config, product, quotedDebtCoins),
        currency: product.currency, unitAmount: product.unitAmount, taxPolicy: accepted?.config.taxPolicy ?? config.taxPolicy, taxBehavior: product.taxBehavior};
    }));
    return {products};
  });
}, boundary);
export const createWebStripeCheckout = onCallWithSentry("createWebStripeCheckout", options, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const generation = assertWebClaims(request.auth.uid, request.auth.token);
  const input = z.object({productId: z.string().min(1).max(64), attemptId: z.string().uuid(), quoteFingerprint: z.string().regex(/^[a-f0-9]{64}$/u)}).strict().parse(request.data);
  return sanitized(() => createWebCheckout(request.auth!.uid, generation, input.productId, input.attemptId, input.quoteFingerprint));
}, boundary);
export const reconcileWebStripeCheckout = onCallWithSentry("reconcileWebStripeCheckout", options, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const generation = assertWebClaims(request.auth.uid, request.auth.token);
  const input = z.object({orderId: z.string().regex(/^[a-f0-9]{64}$/u)}).strict().parse(request.data);
  return sanitized(() => reconcileWebOrder(input.orderId, {uid: request.auth!.uid, generation}));
}, boundary);
export const listPendingWebStripeCheckouts = onCallWithSentry("listPendingWebStripeCheckouts", options, async request => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to continue.");
  const generation = assertWebClaims(request.auth.uid, request.auth.token);
  return sanitized(async () => {
    await admin.firestore().runTransaction(transaction => readActiveWebIdentity(transaction, admin.firestore(), request.auth!.uid, generation));
    const rows = await admin.firestore().collection(WEB_STRIPE_ORDERS).where("uid", "==", request.auth!.uid).where("status", "==", "pending").limit(20).get();
    return {orders: rows.docs.map(row => webOrderSchema.parse(row.data())).filter(order => order.generation === generation)
      .map(order => ({orderId: order.orderId, productId: order.productId, attemptId: order.attemptId, createdAtMs: order.createdAtMs}))};
  });
}, boundary);
const eventTypes = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed",
  "checkout.session.expired", "payment_intent.succeeded", "charge.refunded", "refund.updated", "refund.failed", "refund.created",
  "charge.dispute.created", "charge.dispute.updated", "charge.dispute.closed", "charge.dispute.funds_withdrawn", "charge.dispute.funds_reinstated"]);
export const webStripeWebhook = onRequestWithSentry("webStripeWebhook", {region: "us-central1", minInstances: 0,
  invoker: "public", timeoutSeconds: 120, secrets: [webStripeSecretKey, webStripeWebhookSecret]}, async (request, response) => {
  response.set("Cache-Control", "no-store");
  if (request.method !== "POST") {response.status(405).send(""); return;}
  if (!request.rawBody || request.rawBody.byteLength > 262_144) {response.status(413).send(""); return;}
  try {
    await withWebStripeDeadline(async () => {
      const config = webStripeConfig(), stripe = webStripeClient(config);
      const signature = request.get("stripe-signature");
      const secret = webStripeWebhookSecret.value();
      if (!signature || signature.length > 4096 || !/^whsec_[A-Za-z0-9]{16,256}$/u.test(secret)) throw new Error("stripe-signature-invalid");
      let event;
      try {event = stripe.webhooks.constructEvent(request.rawBody, signature, secret, 300);}
      catch {response.status(400).send(""); return;}
      if (event.livemode !== config.livemode || event.account) {response.status(400).send(""); return;}
      if (!eventTypes.has(event.type)) {response.status(200).send(""); return;}
      await verifyWebStripeAccount(stripe, config);
      const resolved = await resolveWebStripeEventOrder(stripe, event.data.object);
      if (resolved) {
        if (resolved.order.config.accountId !== config.accountId || resolved.order.config.livemode !== config.livemode) throw new Error("stripe-account-mismatch");
        await reconcileWebOrder(resolved.order.orderId, undefined, resolved.sessionId);
      }
      response.status(200).send("");
    });
  } catch {response.status(503).send("");}
});
