import {readWebAdsConfiguration} from "../tooling/webAdsBuild.ts";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/web/build/dist");

const privacyUrl = "https://roobsworld.com/privacy";
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted ad-free target and its bundler-owned file inventory. */
export async function auditWebArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "web"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes > 30_000_000) throw new Error("Standalone web runtime exceeds its 30 MB budget");
  const platform = JSON.parse(await readFile(path.join(root, "web-platform-manifest.json"), "utf8"));
  if (JSON.stringify(platform) !== JSON.stringify(readWebAdsConfiguration().manifest)) throw new Error("Web artifact ad configuration differs from reviewed source");
  const adsApproved = platform.ads === "approved";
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
  if (!adsApproved && (!html.includes("connect-src 'none'") || !html.includes("form-action 'none'") || !html.includes("frame-src 'none'"))) {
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
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network API", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["commerce or ads", /\b(?:purchaseAsync|checkout|IAP|showInterstitialAd|showRewardedAd|AdMob)\b/iu],
    ["embedded privileged API", /\b(?:window\.open|navigator\.clipboard|navigator\.geolocation|getUserMedia|requestFullscreen)\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in Web artifact`);
  }
  for (const match of runtime.matchAll(/https?:\/\/[^"'`\s<>\\)]+/gu)) {
    const url = new URL(match[0]);
    if (match[0] !== privacyUrl && !["www.w3.org", "react.dev", ...(adsApproved ? ["pagead2.googlesyndication.com", "fundingchoicesmessages.google.com"] : [])].includes(url.hostname)) {
      throw new Error(`Unreviewed URL in Web runtime: ${url.origin}`);
    }
  }
  if (!adsApproved && /adsbygoogle|adBreakDone|pagead2\.googlesyndication|fundingchoicesmessages|ca-pub-\d{16}|__tcfapi/u.test(runtime)) throw new Error("Disabled web artifact contains Google ads or consent runtime");
  if (adsApproved) {
    for (const marker of ["adsbygoogle", "adConfig", "adBreak", "beforeAd", "afterAd", "adBreakDone", "round-complete-menu", "__tcfapi", "fundingchoicesmessages.google.com"]) {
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
  for (const required of ["main.tsx", "WebLocalPort.ts", "WebPlatformEntry.tsx"]) {
    if (!dependencies.modules.includes(`platforms/web/web/src/${required}`)) {
      throw new Error(`Web emitted graph is missing its local adapter: ${required}`);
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
  return {root, platform, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditWebArtifact(process.argv[2]);
  console.log(`Web artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; isolated runtime and audited content; Google ads ${report.platform.ads}`);
}
