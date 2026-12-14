import {DEFAULT_PRODUCT_PRICING} from "../../../../../src/commerce/pricing/catalog";
import {snowflake} from "../auth/config";
export function discordCommerceCatalog() {
  const mode = process.env.DISCORD_COMMERCE_MODE;
  if (process.env.DISCORD_COMMERCE_WEBHOOKS_READY !== "true" || mode !== "production" && mode !== "test") return {enabled: false as const, test: false, products: []};
  const raw = process.env.DISCORD_COIN_SKUS ?? "";
  if (raw.length > 4000) throw new Error("discord-invalid-catalog");
  const map: unknown = JSON.parse(raw);
  if (!map || typeof map !== "object" || Array.isArray(map)) throw new Error("discord-invalid-catalog");
  const records = map as Record<string, unknown>; const products = DEFAULT_PRODUCT_PRICING.filter(product => product.productId in records).map(product => {
    const skuId = records[product.productId]; if (!snowflake(skuId)) throw new Error("discord-invalid-sku");
    return {productId: product.productId, skuId, coins: product.coins, kind: "consumable" as const};
  });
  if (!products.length || products.length !== Object.keys(records).length || new Set(products.map(product => product.skuId)).size !== products.length) throw new Error("discord-invalid-catalog");
  return {enabled: true as const, test: mode === "test", products};
}
