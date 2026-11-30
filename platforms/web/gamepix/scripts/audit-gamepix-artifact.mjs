import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/gamepix/build/dist");
const sdkUrl = "https://integration.gamepix.com/sdk/v3/gamepix.sdk.js";
const fixedRuntimeUrls = new Set([sdkUrl]);
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditGamePixArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "gamepix"});
  const {root, files, textFiles, totalBytes} = inventory;
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in GamePix artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("GamePix requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("GamePix entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (match[1] !== sdkUrl && (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/"))) {
      throw new Error(`GamePix entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  const configOffset = html.indexOf("window.GamePixConfig");
  const sdkOffset = html.indexOf(sdkUrl);
  const moduleOffset = html.search(/<script[^>]+type=["']module["']/iu);
  const sdkTag = [...html.matchAll(/<script\b[^>]*>/giu)].find(([tag]) => tag.includes(sdkUrl))?.[0];
  if (configOffset < 0 || sdkOffset <= configOffset || moduleOffset <= sdkOffset ||
      !sdkTag || /\b(?:async|defer|type=)/iu.test(sdkTag) || !html.includes('lifecycle: "manual"')) {
    throw new Error("GamePix manual config and blocking SDK must precede the game module and all save access");
  }
  for (const marker of [sdkUrl, "GamePix", "GamePixConfig", ".lifecycle.loading(", ".lifecycle.loaded()",
    ".lifecycle.gameStart()", ".events.on(", ".ads.interstitial()", "happyMoment", "sadMoment", ".lang()",
    "authChanged", "getUser", "gamepix-session-retired", "gamepix-save-before-load", "riddle-quest:gamepix:save:v1"]) {
    if (!runtime.includes(marker)) throw new Error(`GamePix SDK consumer is missing: ${marker}`);
  }
  for (const [label, pattern] of [
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks", /\bGameSnacks\b/u],
    ["Kongregate", /\bkongregateAPI\b|cdn1\.kongregate\.com/u],
    ["CrazyGames", /\bCrazyGames\b|sdk\.crazygames\.com/u],
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network API", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["foreign commerce or ad service", /\b(?:purchaseAsync|checkout|IAP|showInterstitialAd|showRewardedAd|AdMob)\b|adsbygoogle|googlesyndication/iu],
    ["legacy GamePix signals", /\.(?:sendScore|updateScore|sendLevel|updateLevel|gameStop|gameAction)\(/u],
    ["unsupported storage", /\b(?:sessionStorage|indexedDB)\b|document\.cookie/u],
    ["server credentials", /\b(?:GAMEPIX_GAME_TOKEN|game_auth_token|getGameAuthToken)\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in GamePix artifact`);
  }
  for (const match of runtime.matchAll(/https?:\/\/[^"'`\s<>\\)]+/gu)) {
    const url = new URL(match[0]);
    if (!fixedRuntimeUrls.has(match[0]) && !["www.w3.org", "react.dev"].includes(url.hostname)) {
      throw new Error(`Unreviewed URL in GamePix runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "gamepix" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("GamePix must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("gamepix", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "gamepix" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("GamePix dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("gamepix", path.resolve(repository, module));
  for (const required of ["main.tsx", "GamePixSdkPort.ts"]) {
    if (!dependencies.modules.includes(`platforms/web/gamepix/src/${required}`)) {
      throw new Error(`GamePix emitted graph is missing its native consumer: ${required}`);
    }
  }
  if (!dependencies.modules.includes("src/gameplay/components/local/LocalGameApp.tsx")) {
    throw new Error("GamePix lacks its committed-result and gameplay consumers");
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("GamePix artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`GamePix audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditGamePixArtifact(process.argv[2]);
  console.log(`GamePix artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; native SDK, isolated runtime and audited content`);
}
