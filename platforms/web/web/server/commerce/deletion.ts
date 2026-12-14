import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {JestAccountDeletionBusyError} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {stripeRequest, verifyWebStripeAccount, webStripeClient, withWebStripeDeadline} from "./client";
import {assertWebOrderLease, orderRef, webOrderSchema, WEB_STRIPE_ORDERS, withWebOrderLease} from "./orders";

/** Called after canonical writes are fenced/drained. Each retry advances at most five open orders. */
export async function retireWebStripeCheckouts(uid: string, generation: number): Promise<void> {
  await withWebStripeDeadline(async () => {
    const db = admin.firestore();
    const rows = await db.collection(WEB_STRIPE_ORDERS).where("uid", "==", uid).where("status", "==", "pending").limit(5).get();
    for (const row of rows.docs) {
      await withWebOrderLease(row.id, async (order, leaseId) => {
        if (order.uid !== uid || order.generation !== generation) throw new Error("stripe-deletion-owner-mismatch");
        if (order.sessionId) {
          const stripe = webStripeClient(order.config);
          await verifyWebStripeAccount(stripe, order.config);
          const session = await stripeRequest(() => stripe.checkout.sessions.retrieve(order.sessionId!));
          if (session.status === "open") await stripeRequest(() => stripe.checkout.sessions.expire(session.id));
        } else if (order.creationStartedAtMs && Date.now() <= order.createdAtMs + 24 * 3_600_000 + 30_000) {
          // No second Checkout is created to resolve an ambiguous first request. Its fixed expiry is the safe boundary.
          throw new JestAccountDeletionBusyError();
        }
        await db.runTransaction(async transaction => {
          const current = webOrderSchema.parse((await transaction.get(orderRef(order.orderId))).data());
          assertWebOrderLease(current, leaseId);
          transaction.update(row.ref, {status: "deleted", deletedAtMs: Date.now()});
        });
      });
    }
    if (!(await db.collection(WEB_STRIPE_ORDERS).where("uid", "==", uid).where("status", "==", "pending").limit(1).get()).empty) {
      throw new JestAccountDeletionBusyError();
    }
  });
}
