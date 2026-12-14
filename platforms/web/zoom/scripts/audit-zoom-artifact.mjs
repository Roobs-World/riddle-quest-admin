import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import ts from "typescript";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/zoom/build/dist");
const hash = value => createHash("sha256").update(value).digest("hex");
const sdkCalls = ["config", "onAppVisibilityChange", "onMyUserContextChange", "onRunningContextChange", "removeEventListener", "shareApp"];
const capabilities = ["shareApp", "onAppVisibilityChange", "onRunningContextChange", "onMyUserContextChange"];

export async function auditZoomArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "zoom"});
  const {root, files, textFiles, totalBytes} = inventory;
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) {
    if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
      /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) {
      throw new Error(`Source or non-runtime file in Zoom artifact: ${name}`);
    }
  }
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!/^<!doctype html>/iu.test(html) || !/<meta\s[^>]*charset=/iu.test(html)) throw new Error("Zoom entry lacks HTML5 metadata");
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
    if (/^(?:https?:)?\/\//iu.test(match[1]) || match[1].startsWith("/")) throw new Error("Zoom entry resources must be bundled and relative");
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt").map(({source}) => source).join("\n");
  for (const marker of [...capabilities, "riddle-quest:zoom:device-save-v1"]) {
    if (!runtime.includes(marker)) throw new Error(`Zoom native consumer missing: ${marker}`);
  }
  for (const [label, pattern] of [
    ["foreign provider", /cdn\.jest\.com|\bJestSDK\b|connect\.facebook\.net|\bFBInstant\b|\bdevvit(?:-internal)?\b|youtube\.com\/game_api|\bytgame\b|\bGameSnacks\b|kongregate_api|bridge\.playgama/iu],
    ["Firebase", /firebaseio\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["ads", /\b(?:showInterstitialAd|showRewardedAd|AdMob)\b/iu],
    ["credentials", /\b(?:ZOOM_CLIENT_SECRET|ZOOM_SDK_SECRET|ZOOM_API_SECRET)\b/u],
  ]) if (pattern.test(runtime)) throw new Error(`${label} found in Zoom artifact`);
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "zoom" || content.fixture !== false || content.releaseReady !== true || content.locales?.length !== 16 || content.classicRiddleCount !== 180) {
    throw new Error("Zoom requires the complete audited 16-locale release content");
  }
  const dependencyFile = targetDependencyEvidencePath("zoom", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.schemaVersion !== 1 || dependencies.target !== "zoom" || path.resolve(dependencies.outputDirectory) !== root ||
      !Array.isArray(dependencies.modules) || !Array.isArray(dependencies.files)) throw new Error("Zoom dependency evidence mismatched");
  for (const module of dependencies.modules) assertTargetDependency("zoom", path.resolve(repository, module));
  for (const module of ["platforms/web/zoom/src/main.tsx", "platforms/web/zoom/src/zoomSdk.ts", "platforms/web/zoom/src/ZoomGame.tsx",
    "platforms/web/zoom/src/ZoomCopy.ts", "src/app/components/LocalFullGame.tsx", "src/app/components/SdkLocalFullGame.tsx", "src/app/services/localHostServices.ts"]) {
    if (!dependencies.modules.includes(module)) throw new Error(`Zoom emitted graph missing ${module}`);
  }
  if (!dependencies.packages.includes("@zoom/appssdk")) throw new Error("Zoom official SDK missing");
  const sdkPackage = JSON.parse(await readFile(path.join(repository, "node_modules/@zoom/appssdk/package.json"), "utf8"));
  if (sdkPackage.version !== "0.16.43") throw new Error("Zoom SDK pin changed; review the API contract");
  // The official SDK contains other APIs. Audit the actual consumer call set, not strings inside vendor code.
  const source = await readFile(path.join(repository, "platforms/web/zoom/src/zoomSdk.ts"), "utf8");
  const syntax = ts.createSourceFile("zoomSdk.ts", source, ts.ScriptTarget.Latest, true);
  const actualCalls = new Set();
  const visit = node => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.expression.getText(syntax) === "zoomSdk") {
      actualCalls.add(node.expression.name.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(syntax);
  if (JSON.stringify([...actualCalls].sort()) !== JSON.stringify([...sdkCalls].sort())) throw new Error("Zoom native API call set changed");
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) throw new Error("Zoom runtime inventory changed");
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`Zoom audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkVersion: sdkPackage.version, capabilities,
    contentSha256: content.contentSha256, consumerSourceSha256: hash(source), dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditZoomArtifact(process.argv[2]);
  console.log(`Zoom artifact audit passed: ${report.files.length} files / ${(report.totalBytes / 1024 / 1024).toFixed(2)} MiB; SDK ${report.sdkVersion}, full local game, isolated runtime, 16 locales. Native acceptance pending.`);
}
