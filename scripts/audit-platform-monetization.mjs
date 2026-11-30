#!/usr/bin/env node
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {listPlatformReleasePlans} from "./release/platform-releases.mjs";
import {expectedName} from "./release/release-target-names.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (relative) => readFile(path.join(root, relative), "utf8");

export async function auditPlatformMonetization() {
  const [policySource, redditConfigSource, redditProductsSource, redditClient, youtubeAudit, standaloneAudit, yahooEntry, yahooApp] = await Promise.all([
    read("config/platform-monetization.json"),
    read("platforms/web/reddit/devvit.json"),
    read("platforms/web/reddit/products.json"), read("platforms/web/reddit/src/RedditPlatformBootstrap.ts"),
    read("platforms/web/youtube/scripts/audit-youtube-artifact.mjs"),
    read("scripts/web/audit-standalone-artifact.mjs"), read("platforms/web/yahoo/src/main.tsx"),
    read("platforms/web/yahoo/src/YahooApp.tsx"),
  ]);
  const policy = JSON.parse(policySource);
  const failures = [];
  const rows = policy.platforms;
  const names = rows.map(({platform}) => platform);
  /** Every executable release target needs a canonical monetization policy. */
  const expected = new Set(listPlatformReleasePlans().map(expectedName));
  if (policy.schemaVersion !== 1 || new Set(names).size !== names.length) failures.push("Monetization policy must contain unique v1 platform rows.");
  for (const platform of expected) if (!names.includes(platform)) failures.push(`${platform} is missing a monetization policy.`);
  for (const {platform, iap, ads, gate} of rows) {
    if (![platform, iap, ads, gate].every((value) => typeof value === "string" && value.trim())) failures.push(`${platform || "Unknown platform"} has an incomplete monetization policy.`);
  }
  const redditConfig = JSON.parse(redditConfigSource);
  const redditProducts = JSON.parse(redditProductsSource);
  if (typeof redditConfig.permissions?.payments !== "boolean") failures.push("Reddit payment permission must be explicitly enabled or disabled.");
  if (redditConfig.permissions?.payments === false && redditConfig.payments !== undefined) failures.push("Reddit free-play deployments must not register payment products or handlers.");
  if (redditConfig.permissions?.payments === true && (redditConfig.payments?.productsFile !== "products.json" ||
      redditConfig.payments?.endpoints?.fulfillOrder !== "/internal/payments/fulfill" ||
      redditConfig.payments?.endpoints?.refundOrder !== "/internal/payments/refund")) failures.push("Enabled Reddit payments require the exact product catalog and fulfillment/refund handlers.");
  if (!Array.isArray(redditProducts.products) || redditProducts.products.length < 1 || !/purchase\(productId/u.test(redditClient)) failures.push("Reddit Gold products or client purchase flow is missing.");
  if (!/purchase integration/u.test(youtubeAudit)) failures.push("YouTube artifact audit must continue rejecting purchase integration.");
  if (!/import\s*\{YahooApp\}\s*from\s*"\.\/YahooApp"/u.test(yahooEntry) || !/<YahooApp\s*\//u.test(yahooEntry) ||
      !/src\/gameplay\/components\/local\/LocalGameApp/u.test(yahooApp) ||
      !/src\/app\/standalone\/standaloneSdk/u.test(yahooApp) || !/useState\(createStandaloneSdkPort\)/u.test(yahooApp) ||
      !/<YouTubePlayableApp\s+sdk=\{sdk\}/u.test(yahooApp)) failures.push("Yahoo candidate must use the provider-neutral standalone entry.");
  if (!/commerce or advertising/u.test(standaloneAudit) || !/checkout/u.test(standaloneAudit)) failures.push("Yahoo and Netflix candidate audits must reject checkout integration.");
  if (failures.length) throw new Error(`Platform monetization audit failed:\n- ${failures.join("\n- ")}`);
  return rows;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  auditPlatformMonetization()
    .then((rows) => console.log(`Platform monetization audit passed for ${rows.length} targets.`))
    .catch((error) => { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; });
}
