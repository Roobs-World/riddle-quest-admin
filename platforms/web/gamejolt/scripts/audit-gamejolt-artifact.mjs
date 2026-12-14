import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = process.env.GAMEJOLT_BUILD_OUT_DIR?.trim() || path.join(repository, "platforms/web/gamejolt/build/dist");
const sdkUrl = "Game Jolt API 1.2 through owned HTTPS backend";
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditGameJoltArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "gamejolt"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes > 30 * 1024 * 1024 || files.length > 1500) throw new Error("GameJolt artifact exceeds the project 30 MiB / 1500 file budget");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in GameJolt artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("GameJolt requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("GameJolt entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`GameJolt entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  for (const marker of ["exchangeGameJoltIdentity", "gameJoltNative", "syncAwards", "riddle-quest:gamejolt:guest:v1"]) {
    if (!runtime.includes(marker)) throw new Error(`Game Jolt integration missing: ${marker}`);
  }
  for (const [label, pattern] of [
    ["Kongregate", /kongregateAPI|cdn1\.kongregate\.com/iu],
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks", /\bGameSnacks\b/u],
    ["external analytics", /google-analytics|\bgtag\s*\(/iu],
    ["foreign commerce or ads", /\b(?:purchaseAsync|showInterstitialAd|showRewardedAd|AdMob|adsbygoogle)\b|(?:googlesyndication|doubleclick)\.net/iu],
    ["server credentials", /GAMEJOLT_UID_SECRET|GAMEJOLT_PRIVATE_KEY|api\.gamejolt\.com|BEGIN (?:RSA )?PRIVATE KEY/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in GameJolt artifact`);
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "gamejolt" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("GameJolt must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("gamejolt", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "gamejolt" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("GameJolt dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("gamejolt", path.resolve(repository, module));
  if (dependencies.modules.some(module => /(?:@firebase\/(?:analytics|messaging)|src\/observability\/analytics\/(?:googleAnalytics|GoogleAnalyticsConsentRuntime)|platforms\/web\/gamejolt\/server\/)/u.test(module))) {
    throw new Error("External analytics, push or server code reached the GameJolt runtime");
  }
  for (const required of ["main.tsx", "GameJoltPlatformEntry.tsx", "nativeClient.ts", "GameJoltMenu.tsx", "authenticateGameJolt.ts",
    "GameJoltFirebaseAppCheck.ts", "hosted/GameJoltHostedGame.tsx", "hosted/GameJoltHostedStorage.ts", "hosted/gameJoltMatchmaking.ts"]) {
    if (!dependencies.modules.includes(`platforms/web/gamejolt/src/${required}`)) throw new Error(`Missing native consumer: ${required}`);
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("GameJolt artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`GameJolt audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditGameJoltArtifact(process.argv[2]);
  console.log(`GameJolt artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; native API consumers, online authority and audited guest content`);
}
