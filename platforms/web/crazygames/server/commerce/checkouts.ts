import type {Firestore} from "firebase-admin/firestore";
import type {CrazyGamesCommerceState, CrazyGamesCheckout, CrazyGamesReconcile} from "../../shared/commerce/contracts";
import {crazyGamesCommerceConfiguration} from "./configuration";
import {accountRef, checkoutRef, hash, readOwner, receiptRef, receiptSchema, type CommerceOwner} from "./records";

function publicState(state: Awaited<ReturnType<typeof readOwner>>): CrazyGamesCommerceState {
  const config = crazyGamesCommerceConfiguration();
  return {enabled: Boolean(config), sandbox: config?.mode === "sandbox", products: config?.products ?? [],
    coins: state.coins, removeInterstitialAds: state.account.durableReceiptIds.length > 0,
    checkout: state.account.checkout};
}

export const readCrazyGamesCommerce = (db: Firestore, owner: CommerceOwner) =>
  db.runTransaction(async transaction => publicState(await readOwner(transaction, db, owner)));

export async function prepareCrazyGamesCheckout(db: Firestore, owner: CommerceOwner, input: {sku: string; requestId: string}) {
  const config = crazyGamesCommerceConfiguration();
  const product = config?.products.find(candidate => candidate.sku === input.sku);
  if (!product) throw new Error("crazygames-product-unavailable");
  return db.runTransaction(async transaction => {
    const state = await readOwner(transaction, db, owner);
    const id = hash(`${owner.uid}\0${owner.accountGeneration}\0${input.requestId}`);
    const prior = await transaction.get(checkoutRef(db, id));
    if (state.account.checkout) return {checkout: state.account.checkout, mayOpenPayment: false};
    if (prior.exists) throw new Error("crazygames-checkout-already-finished");
    if (product.kind === "durable" && state.account.durableReceiptIds.length > 0) throw new Error("crazygames-product-owned");
    const checkout: CrazyGamesCheckout = {id, sku: input.sku, notBeforeMs: Math.ceil(Date.now() / 1000) * 1000,
      state: "pending", receiptId: null};
    transaction.create(checkoutRef(db, id), {ownerUid: owner.uid, accountGeneration: owner.accountGeneration, checkout, finished: false});
    transaction.set(accountRef(db, owner.uid), {...state.account, checkout});
    return {checkout, mayOpenPayment: true};
  });
}

export async function reconcileCrazyGamesCheckout(db: Firestore, owner: CommerceOwner): Promise<CrazyGamesReconcile> {
  return db.runTransaction(async transaction => {
    const state = await readOwner(transaction, db, owner);
    let checkout = state.account.checkout;
    const receipts = new Map<string, ReturnType<typeof receiptSchema.parse>>();
    const recovery = await transaction.get(db.collection("crazyGamesCommerceReceipts")
      .where("ownerUid", "==", owner.uid).where("consumption", "==", "available").limit(99));
    for (const item of recovery.docs) receipts.set(item.id, receiptSchema.parse(item.data()));
    let boundReceiptId: string | null = null;
    if (checkout) {
      const candidates = await transaction.get(db.collection("crazyGamesCommerceReceipts")
        .where("ownerUid", "==", owner.uid).where("purchasedAtMs", ">=", checkout.notBeforeMs)
        .orderBy("purchasedAtMs").limit(101));
      const matching = candidates.docs.filter(item => {
        const receipt = receiptSchema.parse(item.data());
        return receipt.accountGeneration === owner.accountGeneration && receipt.sku === checkout?.sku &&
          (receipt.checkoutId === null || receipt.checkoutId === checkout?.id) && receipt.status === "paid";
      });
      if (candidates.size === 101 || matching.length > 1) checkout = {...checkout, state: "ambiguous", receiptId: null};
      else if (matching.length === 1 && checkout.state !== "ambiguous") {
        boundReceiptId = matching[0].id;
        receipts.set(boundReceiptId, receiptSchema.parse(matching[0].data()));
        checkout = {...checkout, state: "confirmed", receiptId: boundReceiptId};
      } else if (checkout.state === "confirmed") {
        // A refund can revoke a previously confirmed but unacknowledged receipt.
        checkout = {...checkout, state: "pending", receiptId: null};
      }
    }
    if (boundReceiptId) transaction.update(receiptRef(db, boundReceiptId), {checkoutId: checkout!.id});
    if (checkout) {
      transaction.set(accountRef(db, owner.uid), {...state.account, checkout});
      transaction.update(checkoutRef(db, checkout.id), {checkout});
    }
    return {state: {...publicState(state), checkout}, receipts: [...receipts.entries()]
      .filter(([, line]) => line.ownerUid === owner.uid && line.accountGeneration === owner.accountGeneration && line.status === "paid")
      .map(([id, line]) => ({id, sku: line.sku, quantity: line.quantity, kind: line.kind, coinsAwarded: line.coinsAwarded}))};
  });
}

export async function finishCrazyGamesCheckout(db: Firestore, owner: CommerceOwner, id: string, cancelled: boolean): Promise<void> {
  await db.runTransaction(async transaction => {
    const state = await readOwner(transaction, db, owner);
    const pending = state.account.checkout;
    if (!pending || pending.id !== id) return;
    if (cancelled ? pending.state !== "pending" : pending.state !== "confirmed") throw new Error("crazygames-checkout-unsettled");
    if (!cancelled) {
      if (!pending.receiptId) throw new Error("crazygames-checkout-unsettled");
      const receipt = receiptSchema.parse((await transaction.get(receiptRef(db, pending.receiptId))).data());
      if (receipt.status !== "paid" || receipt.ownerUid !== owner.uid ||
        receipt.accountGeneration !== owner.accountGeneration || receipt.checkoutId !== id) {
        throw new Error("crazygames-checkout-unsettled");
      }
    }
    transaction.set(accountRef(db, owner.uid), {...state.account, checkout: null});
    transaction.update(checkoutRef(db, id), {finished: true, cancelled});
  });
}

/** Native consumption has no idempotency token: permission is returned at most once. */
export async function claimCrazyGamesReceipt(db: Firestore, owner: CommerceOwner, id: string, claimId: string) {
  return db.runTransaction(async transaction => {
    await readOwner(transaction, db, owner);
    const ref = receiptRef(db, id);
    const receipt = receiptSchema.parse((await transaction.get(ref)).data());
    if (receipt.ownerUid !== owner.uid || receipt.accountGeneration !== owner.accountGeneration ||
      receipt.status !== "paid" || receipt.kind !== "consumable") throw new Error("crazygames-receipt-unavailable");
    const claimed = receipt.consumption === "available";
    if (claimed) transaction.update(ref, {consumption: "claimed", claimId, claimedAtMs: Date.now()});
    return {claimed, sku: receipt.sku, quantity: receipt.quantity};
  });
}

export async function completeCrazyGamesReceipt(db: Firestore, owner: CommerceOwner,
  input: {receiptId: string; claimId: string; consumed: boolean}): Promise<void> {
  await db.runTransaction(async transaction => {
    await readOwner(transaction, db, owner);
    const ref = receiptRef(db, input.receiptId);
    const snapshot = await transaction.get(ref);
    const receipt = receiptSchema.parse(snapshot.data());
    if (receipt.ownerUid !== owner.uid || receipt.accountGeneration !== owner.accountGeneration ||
      snapshot.data()?.claimId !== input.claimId) throw new Error("crazygames-receipt-unavailable");
    if (receipt.consumption === "claimed") transaction.update(ref, {consumption: input.consumed ? "complete" : "uncertain"});
  });
}
