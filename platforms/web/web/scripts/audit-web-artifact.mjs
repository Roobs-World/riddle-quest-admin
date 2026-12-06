import {readWebOnlineConfiguration} from "../tooling/webOnlineBuild.ts";
import {readWebAdsConfiguration} from "../tooling/webAdsBuild.ts";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/web/build/dist");

const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted ad-free target and its bundler-owned file inventory. */
export async function auditWebArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "web"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes > 30_000_000) throw new Error("Standalone web runtime exceeds its 30 MB budget");
  const platform = JSON.parse(await readFile(path.join(root, "web-platform-manifest.json"), "utf8"));
  if (JSON.stringify(platform) !== JSON.stringify(readWebAdsConfiguration().manifest)) throw new Error("Web artifact ad configuration differs from reviewed source");
  const adsApproved = platform.ads === "approved";
  const online = JSON.parse(await readFile(path.join(root, "web-online-manifest.json"), "utf8"));
  if (JSON.stringify(online) !== JSON.stringify(readWebOnlineConfiguration().manifest)) throw new Error("Web online configuration differs from reviewed source");
  const onlineEnabled = online.identity === "configured";
  if (platform.schemaVersion !== 1 || platform.target !== "web" || !["disabled", "approved"].includes(platform.ads)) throw new Error("Invalid web platform manifest");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in Web artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("Web requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("Web entry is missing HTML5 metadata");
  }
  if (!adsApproved && !onlineEnabled && (!html.includes("connect-src 'none'") || !html.includes("form-action 'none'") || !html.includes("frame-src 'none'"))) {
    throw new Error("Web entry must deny external connections, forms and frames");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if ((/^(?:https?:)?\/\//iu.test(match[1]) && !(adsApproved && match[1].startsWith("https://fundingchoicesmessages.google.com/"))) || match[1].startsWith("/")) {
      throw new Error(`Web entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  for (const [label, pattern] of [
    ["Kongregate", /\bkongregateAPI\b|cdn1\.kongregate\.com/iu],
    ["CrazyGames", /\bCrazyGames\b|sdk\.crazygames\.com/u],
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks", /\bGameSnacks\b/u],
    ["server credentials", /WEB_UID_SECRET|WEB_STRIPE_SECRET_KEY|WEB_STRIPE_WEBHOOK_SECRET|sk_(?:live|test)_[A-Za-z0-9]{16}|whsec_[A-Za-z0-9]{16}|BEGIN (?:RSA )?PRIVATE KEY|api\.stripe\.com/u],
    ["foreign commerce or ads", /\b(?:purchaseAsync|showInterstitialAd|showRewardedAd|AdMob)\b/u],
    ["external analytics", /google-analytics|\bgtag\s*\(/iu],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in Web artifact`);
  }
  if (!adsApproved && /adsbygoogle|adBreakDone|pagead2\.googlesyndication|fundingchoicesmessages|ca-pub-\d{16}|__tcfapi/u.test(runtime)) throw new Error("Disabled web artifact contains Google ads or consent runtime");
  if (adsApproved) {
    for (const marker of ["adsbygoogle", "adConfig", "adBreak", "beforeAd", "afterAd", "adBreakDone", "round-complete-next", "__tcfapi", "fundingchoicesmessages.google.com"]) {
      if (!runtime.includes(marker)) throw new Error(`Approved web ads runtime is missing ${marker}`);
    }
    if (runtime.includes("data-adbreak-test") || runtime.includes("beforeReward") || runtime.includes("adViewed")) throw new Error("Web production artifact cannot contain test ads or ad rewards");
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "web" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("Web must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("web", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "web" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("Web dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("web", path.resolve(repository, module));
  for (const required of ["main.tsx", "WebLocalPort.ts", "WebPlatformEntry.tsx", "WebOnlineApp.tsx", "identity.ts", "authenticateWeb.ts", "WebFirebaseAppCheck.ts", "WebShopModalPage.tsx", "hosted/WebHostedGame.tsx", "hosted/WebHostedStorage.ts", "hosted/webMatchmaking.ts", "hosted/webCommerce.ts"]) {
    if (!dependencies.modules.includes(`platforms/web/web/src/${required}`)) {
      throw new Error(`Web emitted graph is missing its local adapter: ${required}`);
    }
  }
  if (dependencies.modules.some(module => /(?:@firebase\/(?:analytics|messaging)|src\/observability\/analytics\/(?:googleAnalytics|GoogleAnalyticsConsentRuntime)|platforms\/web\/web\/server\/|node_modules\/stripe\/)/u.test(module))) throw new Error("External analytics, push, Stripe server SDK or server code reached the Web runtime");
  for (const marker of ["beginWebIdentity", "exchangeWebIdentity", "renewWebAppCheck", "getWebStripeCatalog", "createWebStripeCheckout", "reconcileWebStripeCheckout", "listPendingWebStripeCheckouts", "riddle-quest:web:save:v1"]) if (!runtime.includes(marker)) throw new Error(`Missing web consumer: ${marker}`);
  if (adsApproved) {
    for (const required of ["platforms/web/web/src/GoogleH5Ads.ts", "platforms/web/web/src/WebLocalFullGame.tsx",
      "src/app/components/LocalFullGame.tsx", "src/gameplay/components/GameFrameApp.tsx",
      "platforms/web/web/src/WebGuestResultBreak.ts", "src/gameplay/hooks/browser/useResultContinue.ts",
      "src/gameplay/session/completion/resultContinue.ts"]) {
      if (!dependencies.modules.includes(required)) throw new Error(`Approved ads have no full-game consumer: ${required}`);
    }
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("Web artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`Web audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, platform, online, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditWebArtifact(process.argv[2]);
  console.log(`Web artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; isolated runtime and audited content; Google ads ${report.platform.ads}`);
}
