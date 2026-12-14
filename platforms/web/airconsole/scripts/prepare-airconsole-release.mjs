import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditAirConsoleArtifact} from "./audit-airconsole-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/airconsole/build");
const receipts = path.join(buildDirectory, ".airconsole-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/airconsole") throw new Error("AirConsole release requires the deploy/airconsole branch");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["branch", "--show-current"]) !== "deploy/airconsole" || git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("AirConsole release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync("pnpm", ["exec", "jest", "--runInBand", "--no-cache", "--runTestsByPath",
    "platforms/web/airconsole/src/__tests__/airconsoleCloud.test.ts", "platforms/web/airconsole/src/__tests__/airconsoleAds.test.ts"],
  {cwd: repository, env: {...process.env, RIDDLE_QUEST_JEST_GROUP: "interface"}, stdio: "inherit"});
  execFileSync("pnpm", ["build:airconsole"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditAirConsoleArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-airconsole.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("AirConsole ZIP does not match the audited runtime inventory");
  }
  for (const row of report.files) {
    const bytes = execFileSync("unzip", ["-p", temporaryArchive, row.file], {maxBuffer: 32 * 1024 * 1024});
    if (digest(bytes) !== row.sha256) throw new Error(`AirConsole ZIP bytes do not match the audit: ${row.file}`);
  }
  const archive = await readFile(temporaryArchive);
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  const manifest = {
    schemaVersion: 1, platform: "airconsole", artifact: "build-airconsole.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoints: ["screen.html", "controller.html"], files: report.files,
    runtimeBytes: report.totalBytes, sdkVersion: report.sdkVersion, keyboardCommit: report.keyboardCommit, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    gameId: "com.roobsworld.riddlequest",
    persistence: "AirConsole cloud storage for the master controller UID; loaded successfully before writes; local earned economy only",
    nativeBreaks: "Official screen showAd at saved Classic/Daily round dismissal; native onAdShow/onAdComplete pause lifecycle; no third-party advertising",
    validation: {types: true, content: true, locales: true, boundaries: true, artifact: true, testsRun: true, hostedPreview: false, nativeAirConsoleAcceptance: false},
    releaseBoundary: "Provider upload, paired-controller and actual native-break acceptance, required distribution choices, review and publication remain outstanding.",
  };
  const manifestBytes = `${JSON.stringify(manifest, null, 2)}\n`;
  const receiptFile = path.join(receipts, `artifact-${sha256}.json`);
  try { await writeFile(receiptFile, manifestBytes, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || await readFile(receiptFile, "utf8") !== manifestBytes) throw error;
  }
  assertCleanSource();
  await copyFile(immutableArchive, path.join(temporary, "latest.zip"));
  await writeFile(path.join(temporary, "latest.json"), manifestBytes);
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-airconsole.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-airconsole.zip.manifest.json"));
  console.log(`AirConsole immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Private candidate: ${path.join(buildDirectory, "build-airconsole.zip")}. Upload and paired-controller native acceptance are separate.`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
