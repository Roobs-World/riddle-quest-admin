import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";
const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const canonicalOutput = path.join(repository, "platforms/web/airconsole/build/dist");
const hash = value => createHash("sha256").update(value).digest("hex");
const apiUrl = "https://www.airconsole.com/api/airconsole-1.11.0.js";
const keyboardBase = "https://cdn.jsdelivr.net/gh/AirConsole/airconsole-keyboard@286dd190c2550975cf4fc68141a8153b5cbe4032/";
const external = new Set([apiUrl, `${keyboardBase}airconsole-keyboard.js`, `${keyboardBase}airconsole-keyboard.css`]);
export async function auditAirConsoleArtifact(rootDirectory = canonicalOutput) {
  const inventory = await inspectWebTargetArtifact({rootDirectory, target: "airconsole"});
  const {root, files, textFiles, totalBytes} = inventory;
  const relativeFiles = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of relativeFiles) if (name.startsWith("-") || name.split("/").some(part => part.startsWith(".")) ||
    /(?:^|\/)(?:node_modules|server|src|__tests__|package(?:-lock)?\.json)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) throw new Error(`Non-runtime AirConsole file: ${name}`);
  for (const name of ["screen.html", "controller.html"]) {
    const html = await readFile(path.join(root, name), "utf8");
    if (!/^<!doctype html>/iu.test(html) || !html.includes(apiUrl)) throw new Error(`${name} lacks HTML5 / official SDK`);
    for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/giu)) {
      if ((/^(?:https?:)?\/\//iu.test(match[1]) && !external.has(match[1])) || match[1].startsWith("/")) throw new Error(`Unapproved external resource: ${match[1]}`);
    }
    if (name === "controller.html" && (!html.includes(`${keyboardBase}airconsole-keyboard.js`) || !html.includes("sha384-mPcsr83Evq8oovuQRd1J9cLISkIgZ2+mWOVu4IJsgaH4BocTfZ+0oASohO2q24c9") || !html.includes("sha384-7Uqup9FjnrWMs5LITXCuGsbSEEXSAEz7YGN6+TYE+Zj7SURY7T48O0uSgtx1dfbF"))) throw new Error("Pinned official keyboard / SRI missing");
  }
  const runtime = textFiles.filter(({file}) => path.basename(file) !== "third-party-licenses.txt").map(({source}) => source).join("\n");
  for (const marker of ["getMasterControllerDeviceId", "getUID", "requestPersistentData", "storePersistentData", "onPersistentDataStored", "onPersistentDataLoaded", "riddle-quest-progress-v1", "AirConsoleKeyboard", "showAd", "requestBreak", "onNaturalBreak", "onAdShow", "onAdComplete", "onPause", "onResume"]) if (!runtime.includes(marker)) throw new Error(`AirConsole consumer missing: ${marker}`);
  for (const [label, pattern] of [
    ["foreign provider", /cdn\.jest\.com|\bJestSDK\b|connect\.facebook\.net|\bFBInstant\b|\bdevvit(?:-internal)?\b|youtube\.com\/game_api|\bytgame\b|\bGameSnacks\b|kongregate_api|bridge\.playgama|@zoom\/appssdk|html5\.api\.gamedistribution/iu],
    ["Firebase", /firebaseio\.com|cloudfunctions\.net|\bfirebase(?:app|auth|database|firestore|functions|storage)\b/iu],
    ["analytics", /\bSentry\b|sentry\.io|google-analytics|googletagmanager|\bgtag\s*\(/iu],
    ["direct network", /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\s*\(/u],
    ["foreign ads or purchases", /\b(?:showInterstitialAd|showRewardedAd|purchaseProduct)\s*\(|\bAdMob\b|adsbygoogle|googlesyndication|doubleclick\.net/iu],
    ["DOM click bridge", /\.click\(\)|querySelectorAll\(["'](?:button|\[data-remote)/u],
  ]) if (pattern.test(runtime)) throw new Error(`${label} found in AirConsole artifact`);
  const content = JSON.parse(await readFile(path.join(root, "youtube-content-manifest.json"), "utf8"));
  if (content.target !== "airconsole" || content.fixture !== false || content.releaseReady !== true || content.locales?.length !== 16 || content.classicRiddleCount !== 180) throw new Error("AirConsole needs full audited content");
  const dependencyFile = targetDependencyEvidencePath("airconsole", root);
  const dependencies = JSON.parse(await readFile(dependencyFile, "utf8"));
  if (dependencies.target !== "airconsole" || path.resolve(dependencies.outputDirectory) !== root) throw new Error("AirConsole dependency evidence mismatched");
  for (const module of dependencies.modules) assertTargetDependency("airconsole", path.resolve(repository, module));
  for (const module of ["platforms/web/airconsole/src/screenMain.tsx", "platforms/web/airconsole/src/controllerMain.tsx", "platforms/web/airconsole/src/airconsoleScreen.ts", "platforms/web/airconsole/src/airconsoleCloud.ts", "platforms/web/airconsole/src/airconsoleAds.ts", "platforms/web/airconsole/src/remoteRegistry.ts", "platforms/web/airconsole/src/ControllerKeyboard.tsx", "src/gameplay/components/local/LocalGameApp.tsx", "src/gameplay/remote/RemoteControls.tsx", "src/gameplay/local/LocalSoloAuthority.ts"]) if (!dependencies.modules.includes(module)) throw new Error(`AirConsole emitted graph missing ${module}`);
  const expected = dependencies.files.map(({file}) => file).sort();
  if (new Set(expected).size !== expected.length || JSON.stringify(expected) !== JSON.stringify(relativeFiles)) throw new Error("AirConsole runtime inventory changed");
  const fileHashes = [];
  for (const row of dependencies.files) {
    const sha256 = hash(await readFile(path.join(root, row.file)));
    if (row.sha256 !== sha256) throw new Error(`Audited bytes changed: ${row.file}`);
    fileHashes.push({file: row.file, sha256});
  }
  return {root, files: fileHashes.sort((a, b) => a.file.localeCompare(b.file)), totalBytes, sdkVersion: "1.11.0", keyboardCommit: "286dd190c2550975cf4fc68141a8153b5cbe4032", contentSha256: content.contentSha256, dependencyEvidenceSha256: hash(await readFile(dependencyFile))};
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = await auditAirConsoleArtifact(process.argv[2]);
  console.log(`AirConsole artifact audit passed: ${report.files.length} files / ${report.totalBytes} bytes; two entries, SDK1.11.0, pinned keyboard, full16locale content. Native acceptance pending.`);
}
