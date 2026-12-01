import {parseNewgroundsConfig, assertNewgroundsReleaseConfig} from "../src/newgroundsConfig.ts";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/newgrounds/build/dist");
const sdkUrl = "https://www.newgrounds.io/gateway_v3.php";
const fixedRuntimeUrls = new Set([sdkUrl, "https://roobsworld.com/privacy", "https://www.newgrounds.com"]);
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditNewgroundsArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "newgrounds"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes >= 20_000_000) throw new Error("Newgrounds candidate exceeds its reviewed 20 MB runtime budget");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in Newgrounds artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("Newgrounds requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("Newgrounds entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`Newgrounds entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  const sourceConfig = parseNewgroundsConfig(JSON.parse(await readFile(new URL("../newgrounds.config.json", import.meta.url), "utf8")));
  const encodedConfig = JSON.stringify(sourceConfig).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  if (!html.includes(`name="newgrounds-config" content="${encodedConfig}"`)) throw new Error("Newgrounds artifact configuration is not bound to its source");
  let configurationReady = true;
  try { assertNewgroundsReleaseConfig(sourceConfig); } catch { configurationReady = false; }
  for (const marker of [sdkUrl, "App.startSession", "App.checkSession", "App.endSession", "Gateway.ping",
    "CloudSave.loadSlot", "CloudSave.setData", "Medal.getList", "Medal.unlock", "ScoreBoard.getBoards", "ScoreBoard.postScore",
    "newgrounds-account-retired", "newgrounds-save-before-load", "newgrounds-unapproved-save-origin", "ngio_session_id"]) {
    if (!runtime.includes(marker)) throw new Error(`Newgrounds API integration is missing: ${marker}`);
  }
  for (const [label, pattern] of [
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks", /\bGameSnacks\b/u],
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["unreviewed network API", /\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["Kongregate", /cdn1\.kongregate\.com|\bkongregateAPI\b/u],
    ["GameDistribution", /gamedistribution\.com|\bgdsdk\b/u],
    ["commerce or ads", /\b(?:purchaseAsync|checkout|IAP|showInterstitialAd|showRewardedAd|AdMob)\b/iu],
    ["private project credentials", /\b(?:NEWGROUNDS_PRIVATE_KEY|NEWGROUNDS_PASSWORD|aesKey|encryption_key)\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in Newgrounds artifact`);
  }
  for (const match of runtime.matchAll(/https?:\/\/[^"'`\s<>\\)]+/gu)) {
    // Inert references are not requests: three.js GLSL source comments, JSON Schema
    // identifiers and URL templates. Network APIs are rejected separately above.
    const lineStart = runtime.lastIndexOf("\n", match.index) + 1;
    const before = runtime.slice(lineStart, match.index);
    if (before.length <= 160 && /(?:^|\s)\/\/\s|^\s*\*/u.test(before)) continue;
    if (!URL.canParse(match[0])) continue;
    const url = new URL(match[0]);
    if (!fixedRuntimeUrls.has(match[0]) && !sourceConfig.cloudSave.origins.includes(match[0]) && !["www.w3.org", "react.dev", "zod.dev", "json-schema.org"].includes(url.hostname)) {
      throw new Error(`Unreviewed URL in Newgrounds runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "newgrounds" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("Newgrounds must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("newgrounds", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "newgrounds" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("Newgrounds dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("newgrounds", path.resolve(repository, module));
  for (const required of ["main.tsx", "newgroundsApi.ts", "NewgroundsConnection.ts", "newgroundsConfig.ts", "NewgroundsSdkPort.ts", "NewgroundsPlatformEntry.tsx"]) {
    if (!dependencies.modules.includes(`platforms/web/newgrounds/src/${required}`)) {
      throw new Error(`Newgrounds emitted graph is missing its native consumer: ${required}`);
    }
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("Newgrounds artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`Newgrounds audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl, configurationReady, configuration: sourceConfig,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditNewgroundsArtifact(process.argv[2]);
  console.log(`Newgrounds artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; official API consumers, isolated runtime and audited content; configuration ${report.configurationReady ? "populated (hosted verification required)" : "missing (integration candidate only)"}`);
}
