import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";
import {checkCrazyGamesLeaderboard} from "./check-crazygames-leaderboard.mjs";
import {loadEnv} from "vite";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = process.env.CRAZYGAMES_BUILD_OUT_DIR?.trim() || path.join(repository, "platforms/web/crazygames/build/dist");
const sdkUrl = "https://sdk.crazygames.com/crazygames-sdk-v3.js";
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditCrazyGamesArtifact(rootDirectory = canonicalOutput) {
  const fixedRuntimeUrls = new Set([sdkUrl]);
  const configuration = {...loadEnv("crazygames", path.join(repository, "platforms/web/crazygames"), "VITE_"), ...process.env};
  if (configuration.VITE_CRAZYGAMES_BACKEND_URL) fixedRuntimeUrls.add(new URL(configuration.VITE_CRAZYGAMES_BACKEND_URL).origin);
  const leaderboard = await checkCrazyGamesLeaderboard();
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "crazygames"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes > 250_000_000 || files.length > 1500) throw new Error("CrazyGames artifact exceeds the 250 MB / 1500 file limits");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in CrazyGames artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("CrazyGames requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("CrazyGames entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`CrazyGames entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  for (const marker of [sdkUrl, "CrazyGames", "gameplayStart", "gameplayStop", "loadingStart", "loadingStop", "happytime",
    "isUserAccountAvailable", "getUser", "showAuthPrompt", "addAuthListener", "removeAuthListener",
    "addSettingsChangeListener", "removeSettingsChangeListener", "muteAudio", "getItem", "setItem", "requestAd",
    "adStarted", "adFinished", "adError", "midgame", "rewarded", "hasAdblock", "listFriends", "requestResponsiveBanner", "clearBanner",
    "--safe-area-inset-top", "reportGameCompletedPercentage", "setGameContext", "clearGameContext", "isOfflineMode", "riddle-quest:progress:v1",
    "IN_GAME_AUTH", "getUserToken", "exchangeCrazyGamesIdentity", "getCrazyGamesClientConfiguration",
    "updateRoom", "leftRoom", "inviteLink", "addJoinRoomListener", "removeJoinRoomListener",
    "getCatalogItems", "getPlayerInventory", "buyItem", "consumeItem", "setSandbox", "grantCrazyGamesRewardedContinue"]) {
    if (!runtime.includes(marker)) throw new Error(`CrazyGames SDK integration is missing: ${marker}`);
  }
  if (leaderboard.enabled) {
    for (const marker of ["submitScore", "AES-GCM", "getRandomValues", "encryptedScore"]) {
      if (!runtime.includes(marker)) throw new Error(`Enabled CrazyGames leaderboard consumer is missing: ${marker}`);
    }
  } else if (/\bsubmitScore\b/u.test(runtime)) {
    throw new Error("Unconfigured CrazyGames leaderboard submission reached the runtime");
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
    ["server credentials", /CRAZYGAMES_UID_SECRET|CRAZYGAMES_XSOLLA_WEBHOOK_SECRET|BEGIN (?:RSA )?PRIVATE KEY/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in CrazyGames artifact`);
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "crazygames" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("CrazyGames must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("crazygames", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "crazygames" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("CrazyGames dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("crazygames", path.resolve(repository, module));
  if (dependencies.modules.some(module => /(?:@firebase\/(?:analytics|messaging)|src\/observability\/analytics\/(?:googleAnalytics|GoogleAnalyticsConsentRuntime)|platforms\/web\/crazygames\/server\/)/u.test(module))) {
    throw new Error("External analytics, push or server code reached the CrazyGames runtime");
  }
  // Dependency chunks contain SDK endpoint templates, Trusted Types policies and shader citations.
  // Only pure dependency chunks are exempt from the application URL allowlist.
  const dependencyChunks = new Set(dependencies.chunks.filter(chunk =>
    Array.isArray(chunk.modules) && chunk.modules.length > 0 &&
    chunk.modules.every(module => /(?:^|\/)node_modules\//u.test(module))).map(chunk => chunk.file));
  for (const {file, source} of textFiles) {
    const relative = path.relative(root, file).replaceAll("\\", "/");
    if (path.basename(file) === "third-party-licenses.txt" || dependencyChunks.has(relative)) continue;
    for (const match of source.matchAll(/https?:\/\/[^"'`\s<>\\)]+/gu)) {
      const url = new URL(match[0]);
      // CrazyGames allows in-game Privacy Policy and Terms links; only the localized Riddle Quest legal pages are reviewed.
      const legalPage = url.protocol === "https:" && url.hostname === "roobsworld.com" && url.pathname.startsWith("/riddle-quest/");
      if (!fixedRuntimeUrls.has(match[0]) && !legalPage && !["www.w3.org", "react.dev", "images.crazygames.com"].includes(url.hostname)) {
        throw new Error(`Unreviewed application URL in CrazyGames runtime: ${url.origin}`);
      }
    }
  }
  for (const required of ["main.tsx", "crazyGamesSdk.ts", "CrazyGamesSdkPort.ts", "CrazyGamesPlatformEntry.tsx",
    "crazyGamesBanner.ts", "CrazyGamesMenu.tsx", "crazyGamesCopy.ts", "authenticateCrazyGames.ts",
    "CrazyGamesFirebaseAppCheck.ts", "hosted/CrazyGamesHostedGame.tsx", "hosted/crazyGamesRooms.ts",
    "hosted/crazyGamesPresence.ts", "commerce/CrazyGamesCommerce.ts"]) {
    if (!dependencies.modules.includes(`platforms/web/crazygames/src/${required}`)) {
      throw new Error(`CrazyGames emitted graph is missing its native consumer: ${required}`);
    }
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("CrazyGames artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`CrazyGames audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkUrl,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile)), leaderboard};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditCrazyGamesArtifact(process.argv[2]);
  console.log(`CrazyGames artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; native SDK, online authority, commerce consumers and audited guest content`);
}
