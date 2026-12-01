import {parsePlaygamaConfig, assertPlaygamaReleaseConfig, playgamaBridgeConfig} from "../src/playgamaConfig.ts";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";
import {auditPlaygamaContent} from "./audit-playgama-content.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/playgama/build/dist");
const sdkUrl = "https://bridge.playgama.com/v2/stable/playgama-bridge.js";
const fixedRuntimeUrls = new Set([sdkUrl, "https://roobsworld.com/privacy"]);
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditPlaygamaArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "playgama"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes >= 20_000_000) throw new Error("Playgama artifact exceeds the reviewed 20 MB application budget");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in Playgama artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("Playgama requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("Playgama entry is missing HTML5 metadata");
  }
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/iu)?.[1];
  const firstScript = head?.match(/<script\b[^>]*>[\s\S]*?<\/script>/iu)?.[0];
  if (firstScript !== `<script src="${sdkUrl}"></script>` || html.split(sdkUrl).length !== 2) {
    throw new Error("Playgama Bridge must be the first head script, loaded once without async, defer or module attributes");
  }
  if (/<link\b[^>]*rel=["']stylesheet["']/iu.test(html)) {
    throw new Error("Playgama game styles must wait for Bridge initialization");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (match[1] === sdkUrl) continue;
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`Playgama entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  // The shared game frame's same-origin message channel is not a launch restriction; every other parent/top/host read still fails.
  const frameScan = runtime
    .replaceAll(/window\.parent===window|window\.parent\.postMessage\(\{\.\.\.[a-z]+,sentAt:Date\.now\(\)\},window\.location\.origin\)/gu, "")
    .replaceAll(/[a-z]+\.origin===window\.location\.origin&&[a-z]+\.source===window\.parent/gu, "");
  const configuration = parsePlaygamaConfig(JSON.parse(await readFile(new URL("../playgama.config.json", import.meta.url), "utf8")));
  const encoded = JSON.stringify(configuration).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  if (!html.includes(`name="playgama-config" content="${encoded}"`)) throw new Error("Playgama artifact config is not bound to source");
  const bridgeConfig = JSON.parse(await readFile(path.join(root, "playgama-bridge-config.json"), "utf8"));
  if (JSON.stringify(bridgeConfig) !== JSON.stringify(playgamaBridgeConfig())) throw new Error("Playgama Bridge config or safe ad policy changed");
  let configurationReady = true;
  try { assertPlaygamaReleaseConfig(configuration); } catch { configurationReady = false; }
  for (const marker of [sdkUrl, "initialize", "configFilePath", "qa_tool", "setGameLoadingProgress", "game_ready", "gameplay_started", "gameplay_stopped",
    "level_completed", "level_failed", "PAUSE_STATE_CHANGED", "AUDIO_STATE_CHANGED", "INTERSTITIAL_STATE_CHANGED", "showInterstitial",
    "isAuthorizationSupported", "authorize", "playgama-session-retired", "playgama-save-before-load", "playgama-account-changed"]) {
    if (!runtime.includes(marker)) throw new Error(`Playgama Bridge consumer is missing: ${marker}`);
  }
  for (const [label, pattern] of [
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks", /\bGameSnacks\b/u],
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network API", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    // Shared copy mentions checkout in prose; real-money checkout is detected by its provider hosts.
    ["commerce or non-native ads", /\b(?:purchaseAsync|IAP|showInterstitialAd|showRewardedAd|showRewarded|AdMob|adsbygoogle|gdsdk)\b|js\.stripe\.com|checkout\.stripe\.com|pay\.jest\.com/iu],
    ["Kongregate", /cdn1\.kongregate\.com|\bkongregateAPI\b/u],
    ["private credentials", /\b(?:PLAYGAMA_API_KEY|PLAYGAMA_PASSWORD|game_auth_token|getGameAuthToken)\b/u],
    ["forced Bridge adapter", /\bforciblySetPlatformId\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
    ["URL or frame launch restriction", /playgama-approved-host-required|\bgameOrigins\b|\bwindow\.(?:top|parent)\b|\blocation\.(?:origin|host|hostname)\b/u],
  ]) {
    if (pattern.test(label === "URL or frame launch restriction" ? frameScan : runtime)) throw new Error(`${label} found in Playgama artifact`);
  }
  // Comment and schema identifiers inside three.js and JSON-schema code; never fetched.
  const referenceOnlyHosts = new Set(["belcour.github.io", "blog.selfshadow.com", "byteblacksmith.com", "casual-effects.com",
    "cdn2.unrealengine.com", "filmicworlds.com", "github.com", "google.github.io", "graphicrants.blogspot.com",
    "graphics.stanford.edu", "iolite-engine.com", "jcgt.org", "json-schema.org", "mmikk.github.io", "modelviewer.dev",
    "seblagarde.files.wordpress.com", "twitter.com", "www.cs.utah.edu", "www.itu.int", "www.jcgt.org", "www.shadertoy.com",
    "www.thetenthplanet.de"]);
  for (const match of runtime.matchAll(/https?:\/\/[^"'`\s<>\\)]+/gu)) {
    // Template-literal fragments such as "http://[${host}]" are code, not addresses.
    if (match[0].includes("${")) continue;
    const url = new URL(match[0]);
    if (!fixedRuntimeUrls.has(match[0]) && !["www.w3.org", "react.dev"].includes(url.hostname) && !referenceOnlyHosts.has(url.hostname)) {
      throw new Error(`Unreviewed URL in Playgama runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  const contentReview = await auditPlaygamaContent(content, textFiles);
  const dependencyFile = targetDependencyEvidencePath("playgama", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "playgama" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("Playgama dependency evidence is missing or mismatched");
  const moduleScripts = [...html.matchAll(/<script\b([^>]*)>/giu)]
    .filter(([, attributes]) => /\btype=["']module["']/iu.test(attributes));
  const startupFile = moduleScripts[0]?.[1].match(/\bsrc=["']\.\/([^"']+)["']/iu)?.[1];
  if (moduleScripts.length !== 1 || !startupFile || !Array.isArray(dependencies.chunks)) {
    throw new Error("Playgama must have one audited startup module");
  }
  const startupChunks = new Set();
  const visitStartup = file => {
    if (startupChunks.has(file)) return;
    startupChunks.add(file);
    const chunk = dependencies.chunks.find(row => row.file === file);
    if (!chunk || !Array.isArray(chunk.imports)) throw new Error("Playgama startup graph is incomplete");
    for (const imported of chunk.imports) visitStartup(imported);
  };
  visitStartup(startupFile);
  for (const [, attributes] of html.matchAll(/<link\b([^>]*)>/giu)) {
    if (!/\brel=["']modulepreload["']/iu.test(attributes)) continue;
    const preloaded = attributes.match(/\bhref=["']\.\/([^"']+)["']/iu)?.[1];
    if (!preloaded || !startupChunks.has(preloaded)) {
      throw new Error("Playgama game modules must wait for Bridge initialization");
    }
  }
  for (const module of dependencies.modules) assertTargetDependency("playgama", path.resolve(repository, module));
  for (const required of ["main.tsx", "mountPlaygamaGame.tsx", "playgamaStartupError.ts", "playgamaSdk.ts", "playgamaConfig.ts", "PlaygamaSdkPort.ts", "PlaygamaPlatformEntry.tsx", "ReadyPlaygamaGame.tsx", "audio/PlaygamaAudio.ts", "audio/PlaygamaAudioToggle.tsx"]) {
    if (!dependencies.modules.includes(`platforms/web/playgama/src/${required}`)) {
      throw new Error(`Playgama emitted graph is missing its native consumer: ${required}`);
    }
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("Playgama artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`Playgama audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  for (const audio of ["cozy-puzzle", "action", "win", "loss"]) {
    const sourceHash = hash(await readFile(new URL(`../src/audio/assets/${audio}.mp3`, import.meta.url)));
    if (!fileHashes.some(row => row.file.startsWith(`assets/${audio}-`) && row.file.endsWith(".mp3") && row.sha256 === sourceHash)) {
      throw new Error(`Playgama licensed audio is missing or changed in emitted bytes: ${audio}`);
    }
  }
  const audioNotice = await readFile(new URL("../src/audio/assets/AUDIO-NOTICES.txt", import.meta.url), "utf8");
  if (!(await readFile(path.join(root, "third-party-licenses.txt"), "utf8")).includes(audioNotice)) {
    throw new Error("Playgama audio license notice is missing from the artifact");
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl, configuration, configurationReady,
    contentSha256: content.contentSha256, contentReview, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditPlaygamaArtifact(process.argv[2]);
  console.log(`Playgama artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; official Bridge consumers, isolated runtime and audited content; configuration ${report.configurationReady ? "populated (hosted verification required)" : "missing (integration candidate only)"}`);
}
