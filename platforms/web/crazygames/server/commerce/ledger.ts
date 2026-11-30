import type {Firestore} from "firebase-admin/firestore";
import {crazyGamesIdentityId, readActiveCrazyGamesIdentity} from "../auth/identity";
import type {CrazyGamesCommerceConfiguration} from "./configuration";
import type {CrazyGamesVerifiedOrder} from "./webhookContract";
import {accountRef, accountSchema, addCoins, hash, orderRef, orderSchema,
  readOwner, receiptRef, receiptSchema, safeCoins} from "./records";

/** Only this verified webhook path may grant purchased currency or remove advertisements. */
export async function applyCrazyGamesOrder(db: Firestore, order: CrazyGamesVerifiedOrder,
  config: CrazyGamesCommerceConfiguration): Promise<void> {
  const identityId = crazyGamesIdentityId(config.gameId, order.userId);
  const fingerprint = hash(JSON.stringify({project: order.projectId, mode: order.mode,
    order: order.orderId, transaction: order.transactionId, identityId, items: order.items}));
  const ref = orderRef(db, order.receiptId);
  await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(ref);
    const existing = snapshot.exists ? orderSchema.parse(snapshot.data()) : null;
    if (existing && existing.fingerprint !== fingerprint) throw new Error("crazygames-order-conflict");
    if (existing && (existing.status !== "paid" || order.kind === "paid")) return;
    if (order.kind === "refunded") {
      if (!existing) {
        // A refund delivered before payment permanently prevents a later grant.
        transaction.create(ref, {fingerprint, ownerUid: null, accountGeneration: 0,
          status: "refunded", receiptIds: []});
        return;
      }
      if (!existing.ownerUid) {
        transaction.update(ref, {status: "refunded"});
        return;
      }
      const owner = {uid: existing.ownerUid, accountGeneration: existing.accountGeneration};
      const state = await readOwner(transaction, db, owner);
      const receipts = await transaction.getAll(...existing.receiptIds.map(id => receiptRef(db, id)));
      let coins = state.coins;
      let debt = state.account.coinDebt;
      for (const receipt of receipts) {
        const line = receiptSchema.parse(receipt.data());
        if (line.orderId !== ref.id || line.ownerUid !== owner.uid || line.accountGeneration !== owner.accountGeneration ||
          line.status !== "paid") throw new Error("crazygames-refund-receipt-conflict");
        const removed = Math.min(coins, line.grossCoins);
        coins -= removed;
        debt = addCoins(debt, line.grossCoins - removed);
      }
      transaction.update(db.doc(`users/${owner.uid}`), {coins});
      transaction.set(accountRef(db, owner.uid), {...state.account, coinDebt: debt,
        durableReceiptIds: state.account.durableReceiptIds.filter(id => !existing.receiptIds.includes(id))});
      for (const receipt of receipts) transaction.update(receipt.ref, {status: "refunded", consumption: "complete"});
      transaction.update(ref, {status: "refunded"});
      return;
    }
    const identity = await readActiveCrazyGamesIdentity(transaction, db, {identityId, gameId: config.gameId});
    if (order.purchasedAtMs === null || order.purchasedAtMs < identity.generationStartedAtMs) {
      transaction.create(ref, {fingerprint, ownerUid: null, accountGeneration: 0, status: "deleted", receiptIds: []});
      return;
    }
    const [profile, account] = await transaction.getAll(db.doc(`users/${identity.uid}`), accountRef(db, identity.uid));
    const state = accountSchema.parse(account.data() ?? {});
    let coins = safeCoins(profile.data()?.coins);
    let debt = state.coinDebt;
    const durableReceiptIds = [...state.durableReceiptIds];
    const lines = order.items.map(item => {
      const product = config.products.find(candidate => candidate.sku === item.sku);
      if (!product) throw new Error("crazygames-product-unconfigured");
      const id = hash(`${ref.id}\0${item.sku}`);
      const grossCoins = safeCoins(product.coins * item.quantity);
      const repaid = Math.min(debt, grossCoins);
      const awarded = grossCoins - repaid;
      debt -= repaid;
      coins = addCoins(coins, awarded);
      if (product.kind === "durable") durableReceiptIds.push(id);
      return {id, value: {ownerUid: identity.uid, accountGeneration: identity.accountGeneration,
        orderId: ref.id, sku: item.sku, quantity: item.quantity, kind: product.kind,
        grossCoins, coinsAwarded: awarded, purchasedAtMs: order.purchasedAtMs,
        status: "paid", consumption: product.kind === "consumable" ? "available" : "complete", checkoutId: null}};
    });
    if (durableReceiptIds.length > 1000) throw new Error("crazygames-durable-receipt-limit");
    transaction.update(db.doc(`users/${identity.uid}`), {coins, hasPurchasedApp: true});
    transaction.set(accountRef(db, identity.uid), {...state, coinDebt: debt, durableReceiptIds});
    transaction.create(ref, {fingerprint, ownerUid: identity.uid, accountGeneration: identity.accountGeneration,
      status: "paid", receiptIds: lines.map(line => line.id)});
    for (const line of lines) transaction.create(receiptRef(db, line.id), line.value);
  });
}
