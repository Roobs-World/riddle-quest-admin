import {createHash, randomUUID} from "node:crypto";
import {z} from "zod";
import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {readActiveWebIdentity} from "../auth/identity";
import {webStripeConfigSchema, type WebStripeConfig, type WebStripeProduct} from "./config";
import {webQuoteFingerprint} from "./quote";

export const WEB_STRIPE_ORDERS = "webStripeOrders";
export const WEB_STRIPE_ACCOUNTS = "webStripeAccounts";
const count = z.number().int().nonnegative();
export const webOrderSchema = z.object({schemaVersion: z.literal(1), provider: z.literal("web"),
  uid: z.string().regex(/^web_[a-f0-9]{40}$/u), identityId: z.string().regex(/^web_[a-f0-9]{64}$/u), generation: z.number().int().min(1).max(1_000_000),
  orderId: z.string().regex(/^[a-f0-9]{64}$/u), attemptId: z.string().uuid(), createdAtMs: count,
  config: webStripeConfigSchema, productId: z.string(), sessionId: z.string().nullable(), paymentIntentId: z.string().nullable(),
  appliedCoins: count, verifiedReversedAmount: count, status: z.enum(["pending", "paid", "expired", "deleted"]),
  quotedDebtCoins: count, quotedNetCoins: count, initialSettlementApplied: z.boolean(),
  quoteFingerprint: z.string().regex(/^[a-f0-9]{64}$/u),
  leaseId: z.string().nullable(), leaseUntilMs: count,
}).passthrough().refine(order => {
  const product = order.config.products.find(value => value.id === order.productId);
  return Boolean(product && order.quotedDebtCoins <= product.coins && order.quotedNetCoins === product.coins - order.quotedDebtCoins &&
    order.appliedCoins <= product.coins && order.quoteFingerprint === webQuoteFingerprint(order.config, product, order.quotedDebtCoins));
}, "stripe-order-quote-conflict");
export type WebStripeOrder = z.infer<typeof webOrderSchema>;
export function orderProduct(order: WebStripeOrder): WebStripeProduct {
  const product = order.config.products.find(value => value.id === order.productId);
  if (!product) throw new Error("stripe-order-conflict");
  return product;
}
export function orderRef(id: string) {
  if (!/^[a-f0-9]{64}$/u.test(id)) throw new Error("stripe-order-invalid");
  return admin.firestore().collection(WEB_STRIPE_ORDERS).doc(id);
}
export async function reserveWebOrder(uid: string, generation: number, productId: string, attemptId: string, quoteFingerprint: string, config: WebStripeConfig) {
  if (!z.string().uuid().safeParse(attemptId).success || !config.products.some(value => value.id === productId)) throw new Error("stripe-product-invalid");
  const orderId = createHash("sha256").update(`web-stripe-v1\0${uid}\0${generation}\0${attemptId}`).digest("hex");
  const db = admin.firestore();
  return db.runTransaction(async transaction => {
    const identity = await readActiveWebIdentity(transaction, db, uid, generation);
    const snapshot = await transaction.get(orderRef(orderId));
    if (snapshot.exists) {
      const order = webOrderSchema.parse(snapshot.data());
      if (order.uid !== uid || order.generation !== generation || order.productId !== productId || order.attemptId !== attemptId ||
          order.quoteFingerprint !== quoteFingerprint) throw new Error("stripe-order-conflict");
      return order;
    }
    const accountRef = db.collection(WEB_STRIPE_ACCOUNTS).doc(identity.identityId);
    const account = await transaction.get(accountRef);
    const debt = account.exists ? account.data()?.coinDebt : 0;
    if (!Number.isSafeInteger(debt) || debt < 0) throw new Error("stripe-ledger-invalid");
    const product = config.products.find(value => value.id === productId)!;
    const slotRef = accountRef.collection("checkoutSlots").doc(`${generation}_${productId}`);
    const slot = await transaction.get(slotRef);
    if (slot.exists) {
      const prior = webOrderSchema.parse((await transaction.get(orderRef(slot.data()!.orderId))).data());
      if (prior.uid !== uid || prior.generation !== generation || prior.productId !== productId) throw new Error("stripe-checkout-slot-conflict");
      if (prior.status === "pending") {
        if (prior.quoteFingerprint !== quoteFingerprint) throw new Error("stripe-quote-changed");
        return prior;
      }
    }
    const quotedDebtCoins = Math.min(debt, product.coins);
    if (quoteFingerprint !== webQuoteFingerprint(config, product, quotedDebtCoins)) throw new Error("stripe-quote-changed");
    const order: WebStripeOrder = {schemaVersion: 1, provider: "web", uid, identityId: identity.identityId, generation,
      orderId, attemptId, createdAtMs: Date.now(), config, productId, sessionId: null, paymentIntentId: null,
      appliedCoins: 0, verifiedReversedAmount: 0, status: "pending", leaseId: null, leaseUntilMs: 0,
      quotedDebtCoins, quotedNetCoins: product.coins - quotedDebtCoins, quoteFingerprint, initialSettlementApplied: false};
    transaction.create(orderRef(orderId), order);
    transaction.set(slotRef, {orderId, generation});
    return order;
  });
}
/** A stale/terminated request cannot commit after a replacement takes its bounded lease. */
export async function withWebOrderLease<T>(id: string, operation: (order: WebStripeOrder, leaseId: string) => Promise<T>): Promise<T> {
  const db = admin.firestore(), ref = orderRef(id), leaseId = randomUUID();
  const order = await db.runTransaction(async transaction => {
    const order = webOrderSchema.parse((await transaction.get(ref)).data());
    if (order.leaseId && order.leaseUntilMs > Date.now()) throw new Error("stripe-order-busy");
    transaction.update(ref, {leaseId, leaseUntilMs: Date.now() + 100_000});
    transaction.set(db.collection(WEB_STRIPE_ACCOUNTS).doc(order.identityId).collection("activeOrders").doc(id),
      {uid: order.uid, generation: order.generation, leaseId, expiresAtMs: Date.now() + 100_000});
    return {...order, leaseId, leaseUntilMs: Date.now() + 100_000};
  });
  try {return await operation(order, leaseId);}
  finally {
    await db.runTransaction(async transaction => {
      const current = (await transaction.get(ref)).data();
      if (current?.leaseId === leaseId) {
        transaction.update(ref, {leaseId: null, leaseUntilMs: 0});
        transaction.delete(db.collection(WEB_STRIPE_ACCOUNTS).doc(order.identityId).collection("activeOrders").doc(id));
      }
    }).catch(() => {});
  }
}
export function assertWebOrderLease(order: WebStripeOrder, leaseId: string): void {
  if (order.leaseId !== leaseId || order.leaseUntilMs <= Date.now()) throw new Error("stripe-order-lease-expired");
}
