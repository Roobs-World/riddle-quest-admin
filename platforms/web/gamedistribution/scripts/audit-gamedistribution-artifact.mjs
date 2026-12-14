import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/gamedistribution/build/dist");
const sdkUrl = "https://html5.api.gamedistribution.com/main.min.js";
const fixedRuntimeUrls = new Set([sdkUrl]);
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditGameDistributionArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "gamedistribution"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes >= 50_000_000) throw new Error("GameDistribution artifact exceeds the project 50 MB package budget");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in GameDistribution artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("GameDistribution requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("GameDistribution entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`GameDistribution entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  const configuration = JSON.parse(await readFile(path.join(repository, "platforms/web/gamedistribution/config.json"), "utf8"));
  const gameId = configuration.gameId;
  if (gameId !== null && (typeof gameId !== "string" || !/^[a-f0-9]{32}$/u.test(gameId))) throw new Error("Invalid GameDistribution game ID");
  if (!html.includes(`<meta name="gamedistribution-game-id" content="${gameId ?? ""}">`)) throw new Error("Artifact game ID differs from source configuration");
  for (const marker of [sdkUrl, "GD_OPTIONS", "gdsdk", "SDK_READY", "SDK_ERROR", "SDK_GAME_PAUSE", "SDK_GAME_START", "showAd", "riddle-quest:gamedistribution:save:v1"]) {
    if (!runtime.includes(marker)) throw new Error(`GameDistribution SDK integration is missing: ${marker}`);
  }
  for (const [label, pattern] of [
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks", /\bGameSnacks\b/u],
    ["Kongregate", /kongregateAPI|cdn1\.kongregate\.com/u],
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network API", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["commerce or foreign ads", /\b(?:purchaseAsync|checkout|IAP|showInterstitialAd|showRewardedAd|AdMob)\b|pagead2\.googlesyndication/u],
    ["server credentials", /\b(?:GAMEDISTRIBUTION_API_KEY|game_auth_token|getGameAuthToken)\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in GameDistribution artifact`);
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
      throw new Error(`Unreviewed URL in GameDistribution runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "gamedistribution" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("GameDistribution must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("gamedistribution", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "gamedistribution" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("GameDistribution dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("gamedistribution", path.resolve(repository, module));
  for (const required of ["main.tsx", "gameDistributionSdk.ts", "GameDistributionSdkPort.ts", "GameDistributionPlatformEntry.tsx"]) {
    if (!dependencies.modules.includes(`platforms/web/gamedistribution/src/${required}`)) {
      throw new Error(`GameDistribution emitted graph is missing its native consumer: ${required}`);
    }
  }
  for (const required of ["src/app/components/LocalFullGame.tsx", "src/app/components/SdkLocalFullGame.tsx", "src/app/services/localHostServices.ts"]) {
    if (!dependencies.modules.includes(required)) throw new Error(`GameDistribution full-game consumer missing: ${required}`);
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("GameDistribution artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`GameDistribution audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, gameId, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditGameDistributionArtifact(process.argv[2]);
  console.log(`GameDistribution artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; native SDK, isolated runtime and audited content; provider ID ${report.gameId ? "configured" : "MISSING (candidate only)"}`);
}
