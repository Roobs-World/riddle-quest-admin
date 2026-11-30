import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/itch/build/dist");
// The Multiplayer button sends guests to the online web edition to sign in (owner-approved, 30 November 2026).
const fixedRuntimeUrls = new Set(["https://roobsworld.com/privacy", "https://riddle-quest-web.vercel.app/"]);
const hash = value => createHash("sha256").update(value).digest("hex");

/** Verifies itch.io HTML5 upload limits and the exact provider-free runtime inventory. */
export async function auditItchArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "itch"});
  const {root, files, sizedFiles, textFiles, totalBytes} = inventory;
  if (files.length > 1000) throw new Error("itch.io supports at most 1000 extracted files");
  if (totalBytes > 500_000_000) throw new Error("itch.io artifact exceeds 500 MB extracted");
  if (sizedFiles.some(({bytes}) => bytes > 200_000_000)) throw new Error("itch.io artifact contains a file larger than 200 MB");
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (Array.from(name).length > 240) throw new Error(`itch.io file path exceeds 240 characters: ${name}`);
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
        /(?:^|\/)(?:node_modules|server|src|__tests__|test|tests|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source, secret or non-runtime file in itch.io artifact: ${name}`);
    }
  }
  if (!relativeFiles.includes("index.html")) throw new Error("itch.io requires index.html at the archive root");
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) {
    throw new Error("itch.io entry is missing HTML5 metadata");
  }
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) {
      throw new Error(`itch.io entry has a non-portable resource: ${match[1]}`);
    }
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt")
    .map(({source}) => source).join("\n");
  if (!runtime.includes("riddle-quest:itch:save:v1")) throw new Error("itch.io local save adapter is missing");
  for (const [label, pattern] of [
    ["Kongregate SDK", /kongregate\.com|\bkongregateAPI\b|\bKongregateSdkPort\b/iu],
    ["Jest gaming SDK", /cdn\.jest\.com|\bJestSDK\b/iu],
    ["Facebook SDK", /connect\.facebook\.net|\bFBInstant\b/iu],
    ["Reddit SDK", /\bdevvit(?:-internal)?\b/iu],
    ["YouTube SDK", /youtube\.com\/game_api|\bytgame\b/iu],
    ["GameSnacks SDK", /\bGameSnacks\b/u],
    ["Firebase", /firebaseio\.com|googleapis\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network API", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    // The shared full game carries a dormant purchase flow; itch.io supplies no products, so only real payment or ad
    // integrations are rejected here (SDK calls and hosted checkout endpoints), not the shared UI's "checkout" wording.
    ["commerce or ads", /\b(?:purchaseAsync|IAP|showInterstitialAd|showRewardedAd|AdMob)\b|js\.stripe\.com|checkout\.stripe\.com|pay\.jest\.com/iu],
    ["server credentials", /\b(?:ITCH_API_KEY|KONGREGATE_API_KEY|game_auth_token|getGameAuthToken)\b/u],
    ["browser push", /\b(?:showNotification|PushManager|PushSubscription|pushManager)\b/u],
  ]) {
    if (pattern.test(runtime)) throw new Error(`${label} found in itch.io artifact`);
  }
  // Reviewed reference-only hosts: documentation links in the 3D engine's shader comments and the schema identifier
  // used by the validation library. None are requested at runtime; any other new host still fails this audit.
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
      throw new Error(`Unreviewed URL in itch.io runtime: ${url.origin}`);
    }
  }
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "itch" || content.fixture !== false || content.releaseReady !== true ||
      !Array.isArray(content.locales) || content.locales.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("itch.io must contain the complete audited release content");
  }
  const dependencyFile = targetDependencyEvidencePath("itch", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "itch" ||
      path.resolve(dependencies.outputDirectory) !== root || !Array.isArray(dependencies.modules) ||
      !Array.isArray(dependencies.files)) throw new Error("itch.io dependency evidence is missing or mismatched");
  for (const module of dependencies.modules) assertTargetDependency("itch", path.resolve(repository, module));
  for (const required of ["platforms/web/itch/src/main.tsx", "platforms/web/itch/src/ItchPlatformEntry.tsx",
    "platforms/web/itch/src/ItchSdkPort.ts", "src/app/components/LocalFullGame.tsx", "src/app/components/PlayHostApp.tsx"]) {
    if (!dependencies.modules.includes(required)) throw new Error(`itch.io emitted graph is missing its game entry: ${required}`);
  }
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) {
    throw new Error("itch.io artifact file inventory changed after dependency inspection");
  }
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`itch.io audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes,
    contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditItchArtifact(process.argv[2]);
  console.log(`itch.io artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; provider-free runtime, portable paths and audited content`);
}
