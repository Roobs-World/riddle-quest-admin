import {z} from "zod";
import {crazyGamesGameIdPattern} from "../../shared/auth/gameId";
import {crazyGamesProductSchema} from "../../shared/commerce/contracts";

const schema = z.object({
  projectId: z.number().int().positive(), gameId: z.string().regex(crazyGamesGameIdPattern),
  mode: z.enum(["default", "sandbox"]), webhookVariant: z.literal("combined"),
  verifiedAt: z.string().datetime(), products: z.array(crazyGamesProductSchema).min(1).max(32),
}).strict();
export type CrazyGamesCommerceConfiguration = z.infer<typeof schema>;

export function crazyGamesCommerceConfiguration(includeDisabled = false): CrazyGamesCommerceConfiguration | null {
  if (!includeDisabled && process.env.CRAZYGAMES_COMMERCE_ENABLED !== "1") return null;
  if (includeDisabled && !process.env.CRAZYGAMES_COMMERCE_CONFIGURATION) return null;
  const config = schema.parse(JSON.parse(process.env.CRAZYGAMES_COMMERCE_CONFIGURATION ?? "null"));
  if (config.mode === "sandbox" && (process.env.FUNCTIONS_EMULATOR !== "true") &&
    (!process.env.CRAZYGAMES_SANDBOX_FIREBASE_PROJECT_ID ||
    process.env.GCLOUD_PROJECT !== process.env.CRAZYGAMES_SANDBOX_FIREBASE_PROJECT_ID)) {
    throw new Error("crazygames-sandbox-requires-isolated-backend");
  }
  if (config.gameId !== process.env.CRAZYGAMES_GAME_ID ||
    new Set(config.products.map(product => product.sku)).size !== config.products.length ||
    new Set(config.products.map(product => product.itemId)).size !== config.products.length ||
    Date.parse(config.verifiedAt) > Date.now() ||
    config.products.some(product => product.kind === "consumable"
      ? product.coins < 1 || product.entitlement !== "none"
      : product.coins !== 0 || product.entitlement !== "remove_interstitial_ads")) {
    throw new Error("crazygames-commerce-configuration-invalid");
  }
  return config;
}
