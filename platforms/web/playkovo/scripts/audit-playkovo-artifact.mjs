import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/playkovo/build/dist");
const sdkUrl = "https://playkovo.com/sdk/playkovo-sdk.js";
const fixedRuntimeUrls = new Set([sdkUrl]);
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditPlayKovoArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "playkovo"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes >= 50_000_000) throw new Error("PlayKovo artifact exceeds the project 50 MB package budget");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in PlayKovo artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("PlayKovo requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("PlayKovo entry is missing HTML5 metadata");
  }
  // PlayKovo integration rule: the official SDK is the first script in the document head.
  const head = html.slice(0, html.search(/<\/head>/iu));
  const firstScript = head.match(/<script\b[^>]*>/iu)?.[0] ?? "";
  if (!firstScript.includes(`src="${sdkUrl}"`) || !firstScript.includes('data-playkovo-sdk="v1"')) {
    throw new Error("PlayKovo SDK must be the first script in the document head");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (match[1] === sdkUrl) continue;
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`PlayKovo entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  for (const marker of ["PlayKovoSDK", "playkovo-init-timeout", "gameplayStart", "gameplayStop", "loadingFinished", "isAudioEnabled", "onAudioEnabledChange", "onPause", "onResume", "riddle-quest:playkovo:save:v1"]) {
    if (!runtime.includes(marker)) throw new Error(`PlayKovo SDK integration is missing: ${marker}`);
  }
  for (const [label, pattern] of [
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks", /\bGameSnacks\b/u],
    ["Kongregate", /kongregateAPI|cdn1\.kongregate\.com/u],
    ["GameMonetize", /api\.gamemonetize\.com|\bSDK_OPTIONS\b/u],
    ["GameDistribution", /\bgdsdk\b|\bGD_OPTIONS\b|html5\.api\.gamedistribution/iu],
    ["GamePix", /\bGamePix\b|cdn\.gamepix\.com/u],
    ["Playgama", /bridge\.playgama\.com/u],
    ["CrazyGames", /sdk\.crazygames\.com|window\.CrazyGames/u],
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network API", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["commerce or ads", /\b(?:purchaseAsync|checkout|IAP|showInterstitialAd|showRewardedAd|showInterstitial|showRewarded|AdMob)\b|pagead2\.googlesyndication/u],
    ["server credentials", /\b(?:PLAYKOVO_API_KEY|game_auth_token|getGameAuthToken)\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in PlayKovo artifact`);
  }
  for (const match of runtime.matchAll(/https?:\/\/[^"'`\s<>\\)]+/gu)) {
    // Inert references are not requests: three.js GLSL source comments, JSON Schema
    // identifiers and URL templates. Network APIs are rejected separately above.
    const lineStart = runtime.lastIndexOf("\n", match.index) + 1;
    const before = runtime.slice(lineStart, match.index);
    if (before.length <= 160 && /(?:^|\s)\/\/\s|^\s*\*/u.test(before)) continue;
    if (!URL.canParse(match[0])) continue;
    const url = new URL(match[0]);
    if (!fixedRuntimeUrls.has(match[0]) && !["www.w3.org", "react.dev", "json-schema.org"].includes(url.hostname)) {
      throw new Error(`Unreviewed URL in PlayKovo runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "playkovo" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("PlayKovo must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("playkovo", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "playkovo" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("PlayKovo dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("playkovo", path.resolve(repository, module));
  for (const required of ["main.tsx", "playKovoSdk.ts", "PlayKovoSdkPort.ts", "PlayKovoPlatformEntry.tsx"]) {
    if (!dependencies.modules.includes(`platforms/web/playkovo/src/${required}`)) {
      throw new Error(`PlayKovo emitted graph is missing its native consumer: ${required}`);
    }
  }
  for (const required of ["src/app/components/SdkLocalFullGame.tsx", "src/app/components/LocalFullGame.tsx", "src/app/services/localHostServices.ts", "src/gameplay/persistence/localSave.ts"]) {
    if (!dependencies.modules.includes(required)) throw new Error(`PlayKovo gameplay lifecycle/save consumer missing: ${required}`);
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("PlayKovo artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`PlayKovo audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditPlayKovoArtifact(process.argv[2]);
  console.log(`PlayKovo artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; native SDK, isolated runtime and audited content; no ads or purchases`);
}
