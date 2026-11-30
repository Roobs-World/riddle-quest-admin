import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/gamesnacks/build/dist");
const hash = value => createHash("sha256").update(value).digest("hex");

/** Checks the actual emitted SDK target and its bundler-owned file inventory. */
export async function auditGameSnacksArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "gamesnacks"});
  const {root, files, textFiles, totalBytes} = inventory;
  if (totalBytes >= 100 * 1024 * 1024) throw new Error("GameSnacks artifact exceeds 100 MiB");
  if (inventory.sizedFiles.some(({bytes}) => bytes >= 10 * 1024 * 1024)) throw new Error("GameSnacks file exceeds 10 MiB");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name !== name.toLowerCase() || /[^a-z0-9._/-]/u.test(name) || name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in GameSnacks artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("GameSnacks requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("GameSnacks entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`GameSnacks entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => !["third-party-licenses.txt", "game.json"].includes(path.basename(file)))
    .map(({source}) => source).join("\n");
  for (const marker of ["GameSnacks", "firstFrameReady", "onPause", "onResume", "isEnabled", "subscribe",
    "getItem", "setItem", ".game.ready()", "levelComplete", "gameOver", "score.update", "ad.break", "beforeAd", "adBreakDone",
    "riddle-results-to-menu", "gamesnacks-save-before-load", "gamesnacks-save-too-large",
    "fillText", "roundRect", "gs-canvas", "gs-semantics", "gs-editor", "ResizeObserver"]) {
    if (!runtime.includes(marker)) throw new Error(`GameSnacks SDK consumer is missing: ${marker}`);
  }
  if (!/\.getContext\(["'`]2d["'`]\)/u.test(runtime)) throw new Error("GameSnacks must create its visible Canvas 2D renderer");
  for (const [label, pattern] of [
    ["Jest", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube", /youtube\.com\/game_api|\bytgame\b/iu],
    ["Kongregate", /\bkongregateAPI\b|cdn1\.kongregate\.com/u],
    ["CrazyGames", /\bCrazyGames\b|sdk\.crazygames\.com/u],
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network API", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["foreign commerce or ad service", /\b(?:purchaseAsync|checkout|IAP|showInterstitialAd|showRewardedAd|AdMob)\b|adsbygoogle|googlesyndication/iu],
    ["browser storage", /\b(?:localStorage|sessionStorage|indexedDB)\b|document\.cookie/u],
    ["browser visibility lifecycle", /visibilitychange|visibilityState|document\.hidden/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in GameSnacks artifact`);
  }
  for (const match of runtime.matchAll(/https?:\/\/[^"'`\s<>\\)]+/gu)) {
    const url = new URL(match[0]);
    if (!["www.w3.org", "react.dev"].includes(url.hostname)) {
      throw new Error(`Unreviewed URL in GameSnacks runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "gamesnacks" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("GameSnacks must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("gamesnacks", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "gamesnacks" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("GameSnacks dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("gamesnacks", path.resolve(repository, module));
  for (const required of ["main.tsx", "GameSnacksSdkPort.ts", "GameSnacksCanvasApp.tsx",
    "canvas/CanvasSurface.tsx", "canvas/canvasScene.ts", "canvas/canvasCopy.ts", "canvas/canvas.css"]) {
    if (!dependencies.modules.includes(`platforms/web/gamesnacks/src/${required}`)) {
      throw new Error(`GameSnacks emitted graph is missing its native consumer: ${required}`);
    }
  }
  for (const required of ["src/gameplay/local/LocalSoloAuthority.ts", "src/gameplay/local/hooks/useYouTubePlayableBoot.ts",
    "src/gameplay/local/hooks/useYouTubeReadySession.ts", "src/gameplay/components/local/LocalAnswerInput.tsx",
    "src/gameplay/persistence/YouTubeSaveGate.ts", "src/progression/achievements/localAchievements.ts"]) {
    if (!dependencies.modules.includes(required)) throw new Error(`GameSnacks Canvas graph lacks canonical game behavior: ${required}`);
  }
  for (const forbidden of ["src/gameplay/components/local/LocalGameApp.tsx", "src/gameplay/styles/local-game.css"]) {
    if (dependencies.modules.includes(forbidden)) throw new Error(`GameSnacks must not ship the DOM-rendered game: ${forbidden}`);
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("GameSnacks artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`GameSnacks audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  const metadata = JSON.parse(await readFile(path.join(root, "game.json"), "utf8"));
  const runtimeFiles = relativeFiles.filter(file => file !== "game.json" && !file.startsWith("marketing/"));
  if (metadata.name !== "Riddle Quest" || !/^[0-9a-f]{12}$/u.test(metadata.version) ||
    metadata.entrypoint !== "index.html" || metadata.description.length > 150 ||
    JSON.stringify([...metadata.files].sort()) !== JSON.stringify(runtimeFiles)) {
    throw new Error("GameSnacks metadata does not describe the exact runtime inventory");
  }
  const runtimeBytes = inventory.sizedFiles.filter(({file}) => runtimeFiles.includes(path.relative(root, file).replaceAll("\\", "/")))
    .reduce((total, {bytes}) => total + bytes, 0);
  // The complete runtime is below the initial-download ceiling, including lazy content.
  if (runtimeBytes >= 15 * 1024 * 1024) throw new Error("GameSnacks runtime exceeds 15 MiB initial-download ceiling");
  const metadataImages = [...metadata.developer.logo, ...Object.values(metadata.marketingAssets).flat()];
  for (const image of metadataImages) {
    if (!relativeFiles.includes(image.src) || !image.src.startsWith("marketing/")) throw new Error("Untracked GameSnacks marketing image");
    const bytes = await readFile(path.join(root, image.src));
    if (bytes.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a" ||
      bytes.readUInt32BE(16) !== image.size.width || bytes.readUInt32BE(20) !== image.size.height) {
      throw new Error(`GameSnacks marketing dimensions are inaccurate: ${image.src}`);
    }
  }
  const readinessBlockers = ["Canvas touch, keyboard, IME, accessibility, responsive layout and performance require provider-hosted device validation.",
    "Developer licensing, provider-hosted SDK validation and publication are not verified."];
  const marketing = metadata.marketingAssets;
  if (!marketing.horizontalBanners.some(({size}) => size.width === 1920 && size.height === 1080)) {
    readinessBlockers.push("A 1920x1080 horizontal banner is required.");
  }
  if (!marketing.verticalBanners.some(({size}) => size.width === 1080 && size.height === 1920)) {
    readinessBlockers.push("A 1080x1920 vertical banner is required.");
  }
  if (new Set(marketing.screenshots.map(({src}) => src)).size < 3 || marketing.screenshots.some(({size}) =>
    !((size.width >= 1920 && size.width * 9 === size.height * 16) || (size.height >= 1920 && size.width * 16 === size.height * 9)))) {
    readinessBlockers.push("Three different full-resolution 16:9 or 9:16 screenshots are required.");
  }
  if (!marketing.gameIcons.some(({size}) => size.width === 512 && size.height === 512) ||
    !metadata.developer.logo.some(({size}) => size.width === 512 && size.height === 512)) {
    readinessBlockers.push("512x512 game and developer icons are required, with no transparency or shadows.");
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, runtimeBytes,
    renderer: "Canvas 2D with transparent native input and accessible semantic controls", submissionReady: false, readinessBlockers,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditGameSnacksArtifact(process.argv[2]);
  console.log(`GameSnacks artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; native SDK, isolated runtime and audited content`);
  for (const blocker of report.readinessBlockers) console.log(`Provider-readiness blocker: ${blocker}`);
}
