import type {CommerceCapability, PlatformResult} from "../../../../../src/platform/contracts/capabilities";
import type {ProductSummary, PurchaseResult} from "../../../../../src/platform/contracts/hostServices";
import type {CrazyGamesCommerceState, CrazyGamesReconcile, CrazyGamesStoreHost} from "../../shared/commerce/contracts";
import {tr} from "../../../../../src/localization/browser/i18n";
import {crazyGamesCommerceCopy} from "./copy";
import {crazyGamesCommerceBackend} from "./backend";
import {readCrazyGamesCatalog, readCrazyGamesInventory} from "./catalog";

type Options = {
  sdk: CrazyGamesStoreHost; uid: string; accountGeneration: number; isCurrent(): boolean;
  runDialog<T>(operation: () => Promise<T>): Promise<T>; refreshProfile(): Promise<unknown>;
  onProducts(products: ProductSummary[]): void; onEntitlement?(enabled: boolean): void;
  reportFailure?(error: unknown): void;
};
type Completed = {providerReceiptId: string; newCoins: number; coinsAwarded: number};
const wait = (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds));
const message = (_error: unknown) => tr("GameScreenAlerts.PURCHASE_FAILED_MESSAGE");
const wasCancelled = (error: unknown): boolean => typeof error === "object" && error !== null &&
  "code" in error && error.code === "purchaseCancelled";

/** Native checkout and recovery are bound to one authenticated account lifetime. */
class CrazyGamesCommerce {
  readonly capability: CommerceCapability;
  private readonly options: Options;
  private readonly backend: ReturnType<typeof crazyGamesCommerceBackend>;
  private retired = false;
  private purchasing = false;
  private tail = Promise.resolve();
  private products: ProductSummary[] = [];
  private state: CrazyGamesCommerceState | null = null;

  constructor(options: Options) {
    this.options = options;
    this.backend = crazyGamesCommerceBackend(options.uid, options.accountGeneration, () => this.requireCurrent());
    this.capability = {
      listProducts: async () => {
        try {
          await this.refresh();
          if (!this.state?.enabled || !this.products.length) return {status: "unavailable", message: tr("ErrorMessages.SERVICE_TEMPORARILY_UNAVAILABLE")};
          return {status: "success", value: this.products.map(product => ({id: product.productId,
            title: product.name, description: product.description, price: product.displayPrice, kind: product.productType ?? "consumable"}))};
        } catch (error) {return {status: "retryable-failure", message: message(error)};}
      },
      purchase: productId => this.purchase(productId),
      recover: async () => {
        try {await this.refresh(); return {status: "success", value: undefined};}
        catch (error) {return {status: "retryable-failure", message: message(error)};}
      },
    };
  }

  retire(): void {this.retired = true; this.products = [];}
  private requireCurrent(): void {
    if (this.retired || !this.options.isCurrent()) throw new Error("CrazyGames account changed.");
  }
  private store() {
    this.requireCurrent();
    const store = this.options.sdk.store;
    if (this.options.sdk.environment !== "crazygames" || !store?.isAvailable ||
      [store.getCatalogItems, store.getPlayerInventory, store.buyItem, store.consumeItem, store.setSandbox]
        .some(method => typeof method !== "function")) throw new Error("The CrazyGames shop is unavailable on this device.");
    return store;
  }
  private async exclusive<T>(operation: () => Promise<T>): Promise<T> {
    const previous = this.tail;
    let release = () => undefined as void;
    this.tail = new Promise<void>(resolve => {release = resolve;});
    await previous;
    try {this.requireCurrent(); return await operation();} finally {release();}
  }
  private publish(state: CrazyGamesCommerceState): void {
    this.requireCurrent();
    this.state = state;
    this.options.onEntitlement?.(state.removeInterstitialAds);
    this.options.onProducts(state.enabled ? this.products.filter(product =>
      product.productType !== "durable" || !state.removeInterstitialAds) : []);
  }
  private async catalog(state: CrazyGamesCommerceState): Promise<void> {
    const store = this.store();
    store.setSandbox(state.sandbox);
    this.products = await readCrazyGamesCatalog(store, state.products, () => this.requireCurrent());
    this.publish(state);
  }

  refresh(): Promise<void> {
    return this.exclusive(async () => {
      try {
        this.products = [];
        this.options.onProducts([]);
        const state = await this.backend.configuration();
        this.publish(state);
        if (!state.enabled) {this.products = []; return;}
        this.store().setSandbox(state.sandbox);
        const result = await this.backend.reconcile();
        this.publish(result.state);
        await this.cleanupInventory(result);
        await this.options.refreshProfile();
        this.requireCurrent();
        if (result.state.checkout?.state === "confirmed") await this.backend.acknowledge(result.state.checkout.id);
        await this.catalog(await this.backend.configuration());
      } catch (error) {
        if (!this.retired && this.options.isCurrent()) {this.products = []; this.options.onProducts([]);}
        throw error;
      }
    });
  }

  readonly requestPurchase = async (productId: string): Promise<PurchaseResult> => {
    const result = await this.purchase(productId);
    const kind = this.state?.products.find(product => product.sku === productId)?.kind ?? "consumable";
    if (result.status === "cancelled") return {success: false, cancelled: true, productId, purchaseType: kind};
    if (result.status !== "success") throw new Error(result.message);
    this.requireCurrent();
    return {success: true, productId, purchaseType: kind, newCoins: result.value.newCoins, coinsAwarded: result.value.coinsAwarded};
  };

  private async purchase(productId: string): Promise<PlatformResult<Completed>> {
    if (this.purchasing) return {status: "unavailable", message: crazyGamesCommerceCopy("pending")};
    this.purchasing = true;
    try {return await this.exclusive(() => this.runPurchase(productId));}
    catch (error) {return {status: "retryable-failure", message: message(error)};}
    finally {this.purchasing = false;}
  }
  private async runPurchase(productId: string): Promise<PlatformResult<Completed>> {
    const state = await this.backend.configuration();
    this.publish(state);
    if (!state.enabled) return {status: "unavailable", message: tr("ErrorMessages.SERVICE_TEMPORARILY_UNAVAILABLE")};
    const store = this.store();
    store.setSandbox(state.sandbox);
    // A retry settles its existing reservation before any additional native payment can open.
    if (state.checkout) return this.settle(productId);
    await this.catalog(state);
    const product = state.products.find(candidate => candidate.sku === productId);
    if (!product || !this.products.some(candidate => candidate.productId === productId) ||
      product.kind === "durable" && state.removeInterstitialAds) throw new Error("This CrazyGames item is unavailable.");
    const prepared = await this.backend.prepare(productId, crypto.randomUUID());
    if (!prepared.mayOpenPayment) return this.settle(productId);
    // Xsolla payment_date has second precision. Wait beyond the server's rounded-up cutoff.
    await wait(1100);
    this.requireCurrent();
    try {
      const bought = await this.options.runDialog(async () => {
        this.requireCurrent();
        return this.store().buyItem(product.itemId);
      });
      this.requireCurrent();
      if (bought.itemId !== product.itemId) throw new Error("CrazyGames returned a different item.");
    } catch (error) {
      this.requireCurrent();
      if (wasCancelled(error)) {
        await this.backend.cancel(prepared.checkout.id);
        return {status: "cancelled"};
      }
      // Unknown provider outcomes remain reserved across refreshes; never open a second charge.
      throw error;
    }
    return this.settle(productId);
  }

  private async settle(productId: string): Promise<PlatformResult<Completed>> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      const result = await this.backend.reconcile();
      this.publish(result.state);
      const checkout = result.state.checkout;
      if (!checkout || checkout.sku !== productId) return {status: "unavailable", message: crazyGamesCommerceCopy("pending")};
      if (checkout.state === "ambiguous") return {status: "unavailable",
        message: crazyGamesCommerceCopy("ambiguous")};
      const receipt = result.receipts.find(candidate => candidate.id === checkout.receiptId);
      if (checkout.state === "confirmed" && receipt) {
        await this.cleanupInventory(result);
        await this.options.refreshProfile();
        this.requireCurrent();
        const state = await this.backend.configuration();
        // Once fulfillment is known, a lost acknowledgement cannot turn success into a retry that charges again.
        try {await this.backend.acknowledge(checkout.id);}
        catch (error) {this.requireCurrent(); this.options.reportFailure?.(error);}
        this.publish(state);
        return {status: "success", value: {providerReceiptId: receipt.id, newCoins: state.coins, coinsAwarded: receipt.coinsAwarded}};
      }
      if (attempt < 9) {await wait(1000); this.requireCurrent();}
    }
    return {status: "retryable-failure", message: crazyGamesCommerceCopy("pending")};
  }

  private async cleanupInventory(result: CrazyGamesReconcile): Promise<void> {
    try {
      const store = this.store();
      const inventory = await readCrazyGamesInventory(store, () => this.requireCurrent());
      for (const receipt of result.receipts) {
        this.requireCurrent();
        const count = inventory.get(receipt.sku);
        if (receipt.kind !== "consumable" || typeof count !== "number" || count < receipt.quantity) continue;
        const claimId = crypto.randomUUID();
        const claim = await this.backend.claim(receipt.id, claimId);
        if (!claim.claimed) continue;
        this.requireCurrent();
        let consumed = false;
        try {
          await this.store().consumeItem(claim.sku, claim.quantity);
          consumed = true;
          inventory.set(claim.sku, count - claim.quantity);
        } finally {
          // A lost response is deliberately not retried: native consumption has no receipt key.
          if (!this.retired && this.options.isCurrent()) await this.backend.complete(receipt.id, claimId, consumed);
        }
      }
    } catch (error) {
      this.requireCurrent();
      this.options.reportFailure?.(error);
    }
  }
}

export const createCrazyGamesCommerce = (options: Options) => new CrazyGamesCommerce(options);
