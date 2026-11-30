import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {getJestAccountDeletionRef} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {WEB_IDENTITY_COLLECTION} from "../auth/identity";
import {assertWebOrderLease, orderRef, webOrderSchema} from "./orders";
import {retiredWebGeneration, safeCoins, webFinancialAccount} from "./accountLedger";
import type {VerifiedWebSettlement} from "./verification";

export async function applyWebSettlement(orderId: string, leaseId: string, verified: VerifiedWebSettlement) {
  const db = admin.firestore(), ref = orderRef(orderId);
  return db.runTransaction(async transaction => {
    const order = webOrderSchema.parse((await transaction.get(ref)).data());
    assertWebOrderLease(order, leaseId);
    if (order.sessionId && order.sessionId !== verified.sessionId || order.paymentIntentId && order.paymentIntentId !== verified.paymentIntentId) throw new Error("stripe-receipt-conflict");
    const userRef = db.doc(`users/${order.uid}`), accountRef = webFinancialAccount(order.identityId);
    const retiredRef = retiredWebGeneration(order.identityId, order.generation);
    const paymentRef = verified.paymentIntentId ? db.collection("webStripePayments").doc(verified.paymentIntentId) : null;
    const [profile, account, provider, deletion, payment, retired] = await Promise.all([
      transaction.get(userRef), transaction.get(accountRef), transaction.get(db.collection(WEB_IDENTITY_COLLECTION).doc(order.identityId)),
      transaction.get(getJestAccountDeletionRef(db, order.uid)), paymentRef ? transaction.get(paymentRef) : Promise.resolve(null),
      transaction.get(retiredRef),
    ]);
    if (payment?.exists && (payment.data()?.orderId !== orderId || payment.data()?.uid !== order.uid ||
        payment.data()?.generation !== order.generation)) throw new Error("stripe-payment-reused");
    const active = !deletion.exists && profile.exists && provider.data()?.status === "active" && provider.data()?.uid === order.uid &&
      provider.data()?.accountGeneration === order.generation && profile.data()?.webIdentityId === order.identityId &&
      profile.data()?.webAccountGeneration === order.generation;
    if (paymentRef && !payment?.exists) transaction.create(paymentRef, {orderId, uid: order.uid, generation: order.generation});
    const debt = account.exists ? safeCoins(account.data()?.coinDebt) : 0;
    if (!active) {
      if (!retired.exists || retired.data()?.uid !== order.uid || retired.data()?.generation !== order.generation) throw new Error("stripe-retirement-pending");
      const credit = safeCoins(retired.data()?.coinCredit);
      const suppressed = order.grantSuppressed === true || !order.initialSettlementApplied;
      const delta = !suppressed && verified.status === "paid" ? verified.entitledCoins - order.appliedCoins : 0;
      const repayment = Math.min(debt, Math.max(delta, 0));
      const removed = Math.min(credit, Math.max(-delta, 0));
      transaction.set(accountRef, {coinDebt: safeCoins(debt - repayment + Math.max(-delta, 0) - removed), updatedAtMs: Date.now()}, {merge: true});
      transaction.update(retiredRef, {coinCredit: safeCoins(credit + Math.max(delta, 0) - repayment - removed)});
      transaction.update(ref, {sessionId: verified.sessionId, paymentIntentId: verified.paymentIntentId, status: "deleted",
        grantSuppressed: suppressed, appliedCoins: !suppressed && verified.status === "paid" ? verified.entitledCoins : order.appliedCoins,
        initialSettlementApplied: order.initialSettlementApplied || verified.status === "paid",
        verifiedReversedAmount: verified.reversedAmount, verifiedGrossAmount: verified.grossAmount, reconciledAtMs: Date.now()});
      return {status: "deleted" as const, coins: null};
    }
    const balance = safeCoins(profile.data()?.coins);
    const delta = verified.status === "paid" ? verified.entitledCoins - order.appliedCoins : 0;
    const paidDebt = Math.min(debt, Math.max(delta, 0), order.initialSettlementApplied ? Number.MAX_SAFE_INTEGER : order.quotedDebtCoins);
    const removed = Math.min(balance, Math.max(-delta, 0));
    const nextBalance = safeCoins(balance + Math.max(delta, 0) - paidDebt - removed);
    const nextDebt = safeCoins(debt - paidDebt + Math.max(-delta, 0) - removed);
    if (delta !== 0) {
      transaction.update(userRef, {coins: nextBalance, ...(verified.status === "paid" ? {hasPurchasedApp: true} : {})});
      transaction.set(accountRef, {coinDebt: nextDebt, updatedAtMs: Date.now()}, {merge: true});
    }
    transaction.update(ref, {sessionId: verified.sessionId, paymentIntentId: verified.paymentIntentId, status: verified.status,
      appliedCoins: verified.status === "paid" ? verified.entitledCoins : order.appliedCoins,
      initialSettlementApplied: order.initialSettlementApplied || verified.status === "paid",
      verifiedReversedAmount: verified.reversedAmount, verifiedGrossAmount: verified.grossAmount, reconciledAtMs: Date.now()});
    return {status: verified.status, coins: nextBalance};
  });
}
