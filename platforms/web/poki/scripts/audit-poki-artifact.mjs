import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/poki/build/dist");
const sdkUrl = "https://game-cdn.poki.com/scripts/v2/poki-sdk.js";
const fixedRuntimeUrls = new Set([sdkUrl]);
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditPokiArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "poki"});
  const {root, files, textFiles, totalBytes} = inventory;
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in Poki artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("Poki requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("Poki entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (match[1] !== sdkUrl && (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/"))) {
      throw new Error(`Poki entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/iu)?.[1];
  const firstScript = head?.match(/<script\b[^>]*>[\s\S]*?<\/script>/iu)?.[0];
  if (firstScript !== `<script src="${sdkUrl}"></script>` || html.split(sdkUrl).length !== 2 ||
      /<link\b[^>]*rel=["'](?:stylesheet|modulepreload)["']/iu.test(html)) {
    throw new Error("Poki must load its blocking SDK first and defer all game/CSS modules until initialization settles");
  }
  for (const marker of [sdkUrl, "PokiSDK", "gameLoadingFinished", "gameplayStart", "gameplayStop", "commercialBreak", "rewardedBreak",
    "measure", "movePill", "getUser", "login", "shareableURL", "getURLParam", "poki-session-retired", "poki-save-before-load", "riddle-quest:poki:save:v1"]) {
    if (!runtime.includes(marker)) throw new Error(`Poki SDK consumer is missing: ${marker}`);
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
    ["foreign distribution", /\b(?:GamePix|gdsdk|GameMonetize|Playgama|GD_OPTIONS|SDK_OPTIONS)\b/u],
    // The shared full game clears its keys from sessionStorage inside guarded resets; it never persists there.
    ["unsupported storage", /\bindexedDB\b|document\.cookie/u],
    ["server credentials or unused tokens", /\b(?:POKI_GAME_TOKEN|POKI_TEAM_API_KEY|X-Poki-Team-Api-Key|getToken|verify-token)\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in Poki artifact`);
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
      throw new Error(`Unreviewed URL in Poki runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "poki" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("Poki must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("poki", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "poki" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("Poki dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("poki", path.resolve(repository, module));
  for (const required of ["main.tsx", "mountPoki.tsx", "pokiSdk.ts", "PokiSession.ts", "PokiPlatformEntry.tsx"]) {
    if (!dependencies.modules.includes(`platforms/web/poki/src/${required}`)) {
      throw new Error(`Poki emitted graph is missing its native consumer: ${required}`);
    }
  }
  if (!["src/app/components/SdkLocalFullGame.tsx", "src/app/components/LocalFullGame.tsx", "src/app/services/localHostServices.ts"]
    .every(module => dependencies.modules.includes(module))) {
    throw new Error("Poki lacks its committed-result and gameplay consumers");
  }
  const moduleScripts = [...html.matchAll(/<script\b([^>]*)>/giu)]
    .filter(([, attributes]) => /\btype=["']module["']/iu.test(attributes));
  const startup = moduleScripts[0]?.[1].match(/\bsrc=["']\.\/([^"']+)["']/iu)?.[1];
  if (moduleScripts.length !== 1 || !startup || !Array.isArray(dependencies.chunks)) throw new Error("Poki startup graph is missing");
  const startupChunks = new Set();
  const visit = file => {
    if (startupChunks.has(file)) return;
    startupChunks.add(file);
    const chunk = dependencies.chunks.find(row => row.file === file);
    if (!chunk || !Array.isArray(chunk.modules)) throw new Error("Poki startup membership is missing");
    for (const module of chunk.modules) {
      if (!module.startsWith("\0") && !["platforms/web/poki/index.html", "platforms/web/poki/src/main.tsx", "platforms/web/poki/src/pokiSdk.ts"].includes(module)) {
        throw new Error(`Poki game/storage module executed before SDK initialization: ${module}`);
      }
    }
    for (const imported of chunk.imports) visit(imported);
  };
  visit(startup);
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("Poki artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`Poki audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditPokiArtifact(process.argv[2]);
  console.log(`Poki artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; native SDK, isolated runtime and audited content`);
}
