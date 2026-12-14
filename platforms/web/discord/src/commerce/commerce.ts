import {Events, Platform, PriceUtils, type DiscordSDK} from "@discord/embedded-app-sdk";
import {z} from "zod";
import {encryptedHttpsCallable} from "../../../../../src/platform/firebase/encryptedCallable";
import {firebaseFunctions} from "../../../../../src/platform/firebase/browserClient";
import type {CommerceCapability} from "../../../../../src/platform/contracts/capabilities";
import type {ProductSummary, PurchaseResult} from "../../../../../src/platform/contracts/hostServices";
import {tr} from "../../../../../src/localization/browser/i18n";
const snowflake = z.string().regex(/^[0-9]{17,20}$/u);
const configuration = z.object({enabled: z.boolean(), test: z.boolean(), purchaseDebt: z.number().int().min(0).max(1_000_000_000), products: z.array(z.object({productId: z.string(), skuId: snowflake, coins: z.number().int().positive(), kind: z.literal("consumable")})).max(6)});
const reconciliation = z.object({enabled: z.boolean(), grants: z.array(z.object({entitlementId: snowflake, productId: z.string(), coinsAwarded: z.number().int().nonnegative(), newCoins: z.number().int().nonnegative()})), next: snowflake.nullable()});
export function createDiscordCommerce(options: {
  sdk: DiscordSDK; isCurrent(): boolean; runDialog<T>(operation: () => Promise<T>): Promise<T>;
  onProducts(products: ProductSummary[]): void; onAdjustment(coins: number): void; refreshProfile(): Promise<unknown>;
}) {
  let active = true, purchasing = false, tail = Promise.resolve(), products: ProductSummary[] = [];
  let catalog: z.infer<typeof configuration> | null = null;
  const readConfig = encryptedHttpsCallable<Record<string, never>, unknown>(firebaseFunctions, "getDiscordCommerceConfiguration");
  const reconcile = encryptedHttpsCallable<{entitlementId?: string; before?: string}, unknown>(firebaseFunctions, "reconcileDiscordEntitlements");
  const current = () => active && options.isCurrent();
  const guard = () => {if (!current()) throw new Error("discord-commerce-retired");};
  const exclusive = <T>(operation: () => Promise<T>) => {
    const next = tail.then(async () => {guard(); return operation();}); tail = next.then(() => {}, () => {}); return next;
  };
  const sync = async (entitlementId?: string) => {
    let before: string | undefined; const seen = new Set<string>();
    const grants: z.infer<typeof reconciliation>["grants"] = [];
    for (let page = 0; page < 200; page++) {
      guard(); const result = reconciliation.parse((await reconcile(entitlementId ? {entitlementId} : before ? {before} : {})).data); guard();
      grants.push(...result.grants); if (!result.next) {await options.refreshProfile(); guard(); return grants;}
      if (seen.has(result.next) || entitlementId) throw new Error("discord-invalid-pagination"); seen.add(result.next); before = result.next;
    }
    throw new Error("discord-entitlement-recovery-pending");
  };
  const refresh = () => exclusive(async () => {
    try {
      catalog = configuration.parse((await readConfig({})).data); guard(); options.onAdjustment(catalog.purchaseDebt);
      if (!catalog.enabled) {products = []; options.onProducts([]); return;}
      const hints = await options.sdk.commands.getEntitlements().catch(() => ({entitlements: []})); guard();
      const pending = hints.entitlements.filter(item => item.application_id === options.sdk.clientId && item.consumed !== true &&
        catalog!.products.some(product => product.skuId === item.sku_id) && snowflake.safeParse(item.id).success)
        .sort((a, b) => BigInt(a.id) > BigInt(b.id) ? -1 : 1).slice(0, 3);
      for (const item of pending) {await sync(item.id); guard();}
      await sync(); guard();
      if (options.sdk.platform !== Platform.DESKTOP) {products = []; options.onProducts([]); return;}
      catalog = configuration.parse((await readConfig({})).data); guard(); options.onAdjustment(catalog.purchaseDebt);
      const native = await options.sdk.commands.getSkus(); guard();
      products = catalog.products.flatMap(product => {
        const sku = native.skus.find(sku => sku.id === product.skuId && sku.application_id === options.sdk.clientId && sku.type === 3 && (sku.flags & 4) === 4);
        if (product.coins <= catalog!.purchaseDebt || !sku || !Number.isSafeInteger(sku.price.amount) || sku.price.amount < 0 || !/^[A-Z]{3}$/u.test(sku.price.currency)) return [];
        return [{productId: product.productId, productType: "consumable" as const, name: sku.name, description: "", coins: product.coins - catalog!.purchaseDebt,
          displayPrice: PriceUtils.formatPrice(sku.price), currency: sku.price.currency}];
      });
      options.onProducts(products);
    } catch (error) {if (current()) {products = []; options.onProducts([]);} throw error;}
  });
  const purchase = async (productId: string): Promise<{result: PurchaseResult; receiptId?: string}> => {
    guard(); if (purchasing) throw new Error("discord-checkout-busy"); purchasing = true;
    try {return await exclusive(async () => {
      if (options.sdk.platform !== Platform.DESKTOP || !catalog?.enabled || !products.some(product => product.productId === productId)) throw new Error("discord-product-unavailable");
      const fresh = configuration.parse((await readConfig({})).data); guard();
      if (!fresh.enabled || fresh.purchaseDebt !== catalog.purchaseDebt) throw new Error("discord-catalog-changed");
      const product = catalog.products.find(product => product.productId === productId)!;
      if (!fresh.products.some(value => value.productId === productId && value.skuId === product.skuId && value.coins === product.coins)) throw new Error("discord-catalog-changed");
      const result = await options.runDialog(() => options.sdk.commands.startPurchase({sku_id: product.skuId})); guard();
      if (!result?.length) return {result: {success: false, cancelled: true, productId, purchaseType: "consumable"}};
      const candidates = result.filter(item => item.sku_id === product.skuId && item.application_id === options.sdk.clientId);
      for (const item of candidates) {
        const grants = await sync(snowflake.parse(item.id)); guard();
        const confirmed = grants.find(grant => grant.entitlementId === item.id && grant.productId === productId);
        if (confirmed) return {receiptId: confirmed.entitlementId, result: {success: true, productId, purchaseType: "consumable", coinsAwarded: confirmed.coinsAwarded, newCoins: confirmed.newCoins}};
      }
      throw new Error("discord-purchase-reconciliation-pending");
    });} finally {purchasing = false; if (current()) void refresh().catch(() => {});}
  };
  const requestPurchase = async (productId: string): Promise<PurchaseResult> => (await purchase(productId)).result;
  const failure = () => ({status: "retryable-failure" as const, message: tr("GameScreenAlerts.PURCHASE_FAILED_MESSAGE")});
  const capability: CommerceCapability = {
    async listProducts() {try {await refresh(); return {status: "success", value: products.map(product => ({id: product.productId, title: product.name, description: product.description, price: product.displayPrice, kind: "consumable"}))};} catch {return failure();}},
    async purchase(productId) {try {const {result, receiptId} = await purchase(productId); return result.success && receiptId ? {status: "success", value: {providerReceiptId: receiptId}} : {status: "cancelled"};} catch {return failure();}},
    async recover() {try {await refresh(); return {status: "success", value: undefined};} catch {return failure();}},
  };
  let subscribed = false;
  const changed = () => {if (current() && !purchasing) void refresh().catch(() => {});};
  const unsubscribe = () => {if (subscribed) {subscribed = false; void options.sdk.unsubscribe(Events.ENTITLEMENT_CREATE, changed).catch(() => {});}};
  void options.sdk.subscribe(Events.ENTITLEMENT_CREATE, changed).then(() => {subscribed = true; if (!active) unsubscribe();}).catch(() => {});
  return {capability, requestPurchase, refresh, retire() {active = false; unsubscribe(); products = [];}};
}
