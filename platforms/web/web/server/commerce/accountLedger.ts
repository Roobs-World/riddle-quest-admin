import {admin} from "../../../../../firebase-functions/src/shared/firebaseAdmin";
import {JestAccountDeletionBusyError} from "../../../../../firebase-functions/src/shared/accountDeletion";
import {WEB_STRIPE_ACCOUNTS} from "./orders";

export function safeCoins(value: unknown): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) throw new Error("stripe-ledger-invalid");
  return value;
}
export const webFinancialAccount = (identityId: string) => {
  if (!/^web_[a-f0-9]{64}$/u.test(identityId)) throw new Error("stripe-identity-invalid");
  return admin.firestore().collection(WEB_STRIPE_ACCOUNTS).doc(identityId);
};
export const retiredWebGeneration = (identityId: string, generation: number) => webFinancialAccount(identityId).collection("retiredGenerations").doc(String(generation));

/** Fence/drain precedes this snapshot. Retired credits can only absorb reversals, never fund a later game account. */
export async function prepareWebFinancialDeletion(identityId: string, uid: string, generation: number): Promise<void> {
  const db = admin.firestore(), accountRef = webFinancialAccount(identityId), retiredRef = retiredWebGeneration(identityId, generation);
  const leases = await accountRef.collection("activeOrders").where("uid", "==", uid).limit(100).get();
  if (leases.docs.some(row => row.data().expiresAtMs > Date.now())) throw new JestAccountDeletionBusyError();
  if (!leases.empty) {
    const batch = db.batch();
    for (const row of leases.docs) batch.delete(row.ref, {lastUpdateTime: row.updateTime});
    await batch.commit();
    if (!(await accountRef.collection("activeOrders").where("uid", "==", uid).limit(1).get()).empty) throw new JestAccountDeletionBusyError();
  }
  await db.runTransaction(async transaction => {
    const [profile, account, retired] = await transaction.getAll(db.doc(`users/${uid}`), accountRef, retiredRef);
    if (retired.exists) {
      if (retired.data()?.uid !== uid || retired.data()?.generation !== generation) throw new Error("stripe-retirement-conflict");
      return;
    }
    if (profile.data()?.webIdentityId !== identityId || profile.data()?.webAccountGeneration !== generation) throw new Error("stripe-retirement-profile-missing");
    const balance = safeCoins(profile.data()?.coins), debt = account.exists ? safeCoins(account.data()?.coinDebt) : 0;
    const repayment = Math.min(balance, debt);
    transaction.set(accountRef, {coinDebt: debt - repayment, updatedAtMs: Date.now()}, {merge: true});
    transaction.create(retiredRef, {uid, generation, coinCredit: balance - repayment, retiredAtMs: Date.now()});
  });
}
