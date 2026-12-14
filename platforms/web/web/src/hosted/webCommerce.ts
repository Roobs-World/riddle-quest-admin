import {z} from "zod";
import {firebaseFunctions, auth} from "../../../../../src/platform/firebase/browserClient";
import {encryptedHttpsCallable} from "../../../../../src/platform/firebase/encryptedCallable";
import type {ProductSummary, PurchaseResult} from "../../../../../src/platform/contracts/hostServices";
import {tr} from "../../../../../src/localization/browser/i18n";

const catalogCall = encryptedHttpsCallable<Record<string, never>, unknown>(firebaseFunctions, "getWebStripeCatalog");
const createCall = encryptedHttpsCallable<{productId: string; attemptId: string; quoteFingerprint: string}, unknown>(firebaseFunctions, "createWebStripeCheckout");
const reconcileCall = encryptedHttpsCallable<{orderId: string}, unknown>(firebaseFunctions, "reconcileWebStripeCheckout");
const pendingCall = encryptedHttpsCallable<Record<string, never>, unknown>(firebaseFunctions, "listPendingWebStripeCheckouts");
const catalogSchema = z.object({products: z.array(z.object({productId: z.string(), coins: z.number().int().positive(), currency: z.enum(["gbp", "usd", "eur", "jpy"]),
  quotedDebtCoins: z.number().int().nonnegative(), netCoins: z.number().int().nonnegative(),
  quoteFingerprint: z.string().regex(/^[a-f0-9]{64}$/u),
  unitAmount: z.number().int().positive(), taxPolicy: z.enum(["automatic", "merchant-confirmed-no-tax"]), taxBehavior: z.enum(["inclusive", "exclusive"])}).strict()).max(12)}).strict();
const settlementSchema = z.object({status: z.enum(["pending", "paid", "expired", "deleted"]), coins: z.number().int().nonnegative().nullable()}).strict();
const pendingSchema = z.object({orders: z.array(z.object({orderId: z.string().regex(/^[a-f0-9]{64}$/u), productId: z.string(), attemptId: z.string().uuid(), createdAtMs: z.number().int()})).max(20)}).strict();

export function createWebCommerce(owner: {uid: string; accountGeneration: number; isCurrent: () => boolean}, onPending: () => void) {
  let active = true;
  const current = () => active && owner.isCurrent() && auth.currentUser?.uid === owner.uid;
  const assertCurrent = () => {if (!current()) throw new Error("web-commerce-retired");};
  const prefix = `riddle-quest:web:checkout:${owner.uid}:${owner.accountGeneration}:`;
  return {
    async catalog(): Promise<ProductSummary[]> {
      assertCurrent();
      const result = catalogSchema.parse((await catalogCall({})).data); assertCurrent();
      for (const item of result.products) {
        if (item.netCoins !== item.coins - item.quotedDebtCoins) throw new Error("web-price-quote-invalid");
      }
      // The opaque offer ID travels through the existing shop bridge unchanged, binding the exact rendered quote.
      return result.products.map(item => ({productId: `${item.productId}:${item.quoteFingerprint}`, productType: "consumable", coins: item.netCoins,
        name: `${item.netCoins}${tr("CoinShop.COINS_SUFFIX")}`, description: [item.quotedDebtCoins ? tr("CoinShop.REVERSAL_ADJUSTMENT", {gross: item.coins, debt: item.quotedDebtCoins, net: item.netCoins}) : `${item.coins}${tr("CoinShop.COINS_SUFFIX")}`,
          item.taxPolicy === "automatic" && item.taxBehavior === "exclusive" ? tr("CoinShop.TAX_AT_CHECKOUT") : ""].filter(Boolean).join(" "),
        displayPrice: new Intl.NumberFormat(undefined, {style: "currency", currency: item.currency}).format(item.unitAmount / (item.currency === "jpy" ? 1 : 100)),
        currency: item.currency, price: item.unitAmount / (item.currency === "jpy" ? 1 : 100)}));
    },
    async pending() {assertCurrent(); const result = pendingSchema.parse((await pendingCall({})).data); assertCurrent(); return result.orders;},
    async reconcile(orderId: string) {assertCurrent(); const result = settlementSchema.parse((await reconcileCall({orderId})).data); assertCurrent(); return result;},
    async purchase(offerId: string): Promise<PurchaseResult> {
      assertCurrent();
      const offer = /^([a-z][a-z0-9_-]{1,63}):([a-f0-9]{64})$/u.exec(offerId);
      if (!offer) throw new Error("web-price-quote-unavailable");
      const [, productId, quoteFingerprint] = offer;
      // Opening while the user gesture is live preserves popup permission across the server request.
      let popup: Window | null = null;
      try {popup = window.open("about:blank", "_blank"); if (popup) popup.opener = null;} catch { /* Full-page Checkout remains available. */ }
      const key = `${prefix}${productId}`;
      let stored: {attemptId: string; quoteFingerprint: string} | undefined;
      try {stored = z.object({attemptId: z.string().uuid(), quoteFingerprint: z.string()}).strict().parse(JSON.parse(localStorage.getItem(key) ?? "null"));} catch { /* A server-owned pending slot remains the recovery authority. */ }
      const attemptId = stored?.quoteFingerprint === quoteFingerprint ? stored.attemptId : crypto.randomUUID();
      try {
        try {localStorage.setItem(key, JSON.stringify({attemptId, quoteFingerprint}));} catch { /* The server pending slot prevents duplicate creation. */ }
        const response = z.object({orderId: z.string().regex(/^[a-f0-9]{64}$/u), url: z.string().url().nullable()}).strict().parse((await createCall({productId, attemptId, quoteFingerprint})).data);
        assertCurrent(); onPending();
        if (response.url) {
          const url = new URL(response.url);
          if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com" || url.username || url.password || url.port) throw new Error("web-checkout-url-invalid");
          if (!popup) {location.assign(url.href); throw new Error("web-checkout-navigation");}
          popup.location.replace(url.href);
        }
        const end = Date.now() + 10 * 60_000;
        do {
          const result = settlementSchema.parse((await reconcileCall({orderId: response.orderId})).data); assertCurrent();
          if (result.status === "paid" && result.coins !== null) {
            try {localStorage.removeItem(key);} catch { /* A paid server receipt remains authoritative. */ }
            popup?.close(); onPending();
            return {success: true, productId: offerId, purchaseType: "consumable", newCoins: result.coins};
          }
          if (result.status === "expired") {try {localStorage.removeItem(key);} catch { /* Expired server slots can be replaced. */ } throw new Error("web-checkout-expired");}
          if (result.status === "deleted" || popup?.closed || !response.url) throw new Error("web-checkout-pending");
          await new Promise(resolve => setTimeout(resolve, 2500)); assertCurrent();
        } while (Date.now() < end);
        throw new Error("web-checkout-pending");
      } catch (error) {popup?.close(); if (current()) onPending(); throw error;}
    },
    retire() {active = false;},
  };
}
