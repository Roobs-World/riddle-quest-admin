import {REDDIT_GOLD_PRODUCTS} from "../shared/redditCatalog";
import {parseRedditProductListing, type RedditProductListing} from "../shared/redditProductListing";

/** Pinned Devvit 0.15.4 returns numeric protobuf enums from payments.getProducts(). */
const GOLD_CURRENCY = 200;
const CONSUMABLE_ACCOUNTING = 3;
const PRODUCT_ENVIRONMENT = {sandbox: 1, production: 2} as const;

/** Rejects native catalog drift before exposing display data or offering checkout. */
export function reconcileRedditProducts(value: unknown, environment: "sandbox" | "production"): RedditProductListing[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > REDDIT_GOLD_PRODUCTS.length) {
    throw new Error("invalid-reddit-native-products");
  }
  return parseRedditProductListing(value.map((product: unknown) => {
    if (typeof product !== "object" || product === null || Array.isArray(product)) {
      throw new Error("invalid-reddit-native-products");
    }
    const item = product as Record<string, unknown>;
    if (item.environment !== PRODUCT_ENVIRONMENT[environment] || item.accountingType !== CONSUMABLE_ACCOUNTING ||
      typeof item.price !== "object" || item.price === null || Array.isArray(item.price)) {
      throw new Error("invalid-reddit-native-products");
    }
    const price = item.price as Record<string, unknown>;
    if (price.currency !== GOLD_CURRENCY) throw new Error("invalid-reddit-native-products");
    return {productId: item.sku, goldCost: price.amount, title: item.name, description: item.description};
  }));
}
