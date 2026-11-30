import {createHash} from "node:crypto";
import {z} from "zod";
import type {Firestore, Transaction} from "firebase-admin/firestore";
import {crazyGamesCheckoutSchema} from "../../shared/commerce/contracts";
import {crazyGamesConfiguredGameId} from "../auth/config";
import {readActiveCrazyGamesIdentity} from "../auth/identity";

export const hash = (value: string): string => createHash("sha256").update(value).digest("hex");
export const idSchema = z.string().regex(/^[a-f0-9]{64}$/u);
const integer = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const accountSchema = z.object({coinDebt: integer.default(0),
  durableReceiptIds: z.array(idSchema).max(1000).default([]),
  checkout: crazyGamesCheckoutSchema.nullable().default(null)});
export const receiptSchema = z.object({
  ownerUid: z.string().nullable(), accountGeneration: integer, orderId: idSchema,
  sku: z.string(), quantity: z.number().int().positive().max(100),
  kind: z.enum(["consumable", "durable"]), grossCoins: integer, coinsAwarded: integer,
  purchasedAtMs: integer, status: z.enum(["paid", "refunded", "deleted"]),
  consumption: z.enum(["available", "claimed", "complete", "uncertain"]), checkoutId: idSchema.nullable(),
});
export const orderSchema = z.object({fingerprint: idSchema, ownerUid: z.string().nullable(),
  accountGeneration: integer, status: z.enum(["paid", "refunded", "deleted"]),
  receiptIds: z.array(idSchema).max(32)});
export type CommerceOwner = {uid: string; accountGeneration: number};
export const accountRef = (db: Firestore, uid: string) => db.collection("crazyGamesCommerceAccounts").doc(uid);
export const receiptRef = (db: Firestore, id: string) => db.collection("crazyGamesCommerceReceipts").doc(id);
export const orderRef = (db: Firestore, id: string) => db.collection("crazyGamesCommerceOrders").doc(id);
export const checkoutRef = (db: Firestore, id: string) => db.collection("crazyGamesCommerceCheckouts").doc(id);
export const safeCoins = (value: unknown): number => integer.parse(value);
export const addCoins = (left: number, right: number): number => safeCoins(left + right);

export async function readOwner(transaction: Transaction, db: Firestore, owner: CommerceOwner) {
  const user = await transaction.get(db.doc(`users/${owner.uid}`));
  const profile = user.data();
  if (typeof profile?.crazyGamesIdentityId !== "string") throw new Error("crazygames-commerce-identity-unavailable");
  const identity = await readActiveCrazyGamesIdentity(transaction, db, {
    identityId: profile.crazyGamesIdentityId, gameId: crazyGamesConfiguredGameId(), ...owner,
  });
  const account = accountSchema.parse((await transaction.get(accountRef(db, owner.uid))).data() ?? {});
  return {identity, account, coins: safeCoins(profile.coins)};
}
