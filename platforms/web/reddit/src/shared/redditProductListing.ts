import {REDDIT_GOLD_PRODUCTS, resolveRedditGoldProduct} from "./redditCatalog";

/** Display-only projection of a native product that matches the authoritative catalog. */
export type RedditProductListing = Readonly<{
  productId: string;
  goldCost: number;
  title: string;
  description: string;
}>;

/** Validates the bounded server projection before either runtime uses product display data. */
export function parseRedditProductListing(value: unknown): RedditProductListing[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > REDDIT_GOLD_PRODUCTS.length) {
    throw new Error("invalid-reddit-product-listing");
  }
  const seen = new Set<string>();
  return value.map((product: unknown) => {
    if (typeof product !== "object" || product === null || Array.isArray(product)) {
      throw new Error("invalid-reddit-product-listing");
    }
    const item = product as Record<string, unknown>;
    if (Object.keys(item).length !== 4 || typeof item.productId !== "string" || seen.has(item.productId) ||
      typeof item.title !== "string" || item.title.trim().length === 0 || item.title.length > 120 ||
      typeof item.description !== "string" || item.description.length > 1000) {
      throw new Error("invalid-reddit-product-listing");
    }
    const configured = resolveRedditGoldProduct(item.productId);
    if (item.goldCost !== configured.goldCost) throw new Error("invalid-reddit-product-listing");
    seen.add(configured.productId);
    return {productId: configured.productId, goldCost: configured.goldCost,
      title: item.title, description: item.description};
  });
}
