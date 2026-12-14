import {z} from "zod";
import type {ProductSummary} from "../../../../../src/platform/contracts/hostServices";
import type {CrazyGamesProduct, CrazyGamesStore} from "../../shared/commerce/contracts";

const decimal = z.string().regex(/^\d{1,12}(?:\.\d{1,8})?$/u);
const item = z.object({sku: z.string().min(1).max(128), name: z.string().min(1).max(512),
  description: z.string().max(4096), isFree: z.boolean(), canBeBought: z.boolean(),
  price: z.object({amount: decimal, currency: z.string().regex(/^[A-Z]{3}$/u)}).nullable()});
const catalog = z.object({items: z.array(item).max(50), hasMore: z.boolean()});
const inventory = z.object({items: z.array(z.object({sku: z.string().min(1).max(128),
  quantity: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER).nullable()})).max(50)});

/** Fetch every bounded page afresh: native prices are personalized to the signed-in player. */
export async function readCrazyGamesCatalog(store: CrazyGamesStore, products: CrazyGamesProduct[],
  assertCurrent: () => void): Promise<ProductSummary[]> {
  const seen = new Set<string>();
  const rows: ProductSummary[] = [];
  for (let offset = 0; offset < 5000; offset += 50) {
    assertCurrent();
    const page = catalog.parse(await store.getCatalogItems({limit: 50, offset}));
    assertCurrent();
    for (const value of page.items) {
      if (seen.has(value.sku)) throw new Error("CrazyGames returned a duplicate catalog item.");
      seen.add(value.sku);
      const product = products.find(candidate => candidate.sku === value.sku);
      if (!product || !value.canBeBought || value.isFree || !value.price || Number(value.price.amount) <= 0) continue;
      const price = Number(value.price.amount);
      rows.push({productId: product.sku, productType: product.kind, name: value.name, description: value.description,
        coins: product.coins, displayPrice: new Intl.NumberFormat(undefined, {style: "currency", currency: value.price.currency})
          .format(price), price, currency: value.price.currency});
    }
    if (!page.hasMore) return rows;
    if (page.items.length === 0) throw new Error("CrazyGames returned an incomplete catalog page.");
  }
  throw new Error("The CrazyGames catalog exceeds the supported size.");
}

/** Inventory confirms cleanup availability; ownership alone never authorizes a currency grant. */
export async function readCrazyGamesInventory(store: CrazyGamesStore, assertCurrent: () => void): Promise<Map<string, number | null>> {
  const result = new Map<string, number | null>();
  for (let offset = 0; offset < 5000; offset += 50) {
    assertCurrent();
    const page = inventory.parse(await store.getPlayerInventory({limit: 50, offset}));
    assertCurrent();
    for (const value of page.items) {
      if (result.has(value.sku)) throw new Error("CrazyGames returned a duplicate inventory item.");
      result.set(value.sku, value.quantity);
    }
    if (page.items.length < 50) return result;
  }
  throw new Error("The CrazyGames inventory exceeds the supported size.");
}
