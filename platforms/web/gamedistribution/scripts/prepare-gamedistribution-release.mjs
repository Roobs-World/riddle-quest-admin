import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditGameDistributionArtifact} from "./audit-gamedistribution-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/gamedistribution/build");
const receipts = path.join(buildDirectory, ".gamedistribution-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/gamedistribution") throw new Error("GameDistribution release requires deploy/gamedistribution");
const configuration = JSON.parse(await readFile(path.join(repository, "platforms/web/gamedistribution/config.json"), "utf8"));
if (typeof configuration.gameId !== "string" || !/^[a-f0-9]{32}$/u.test(configuration.gameId)) {
  throw new Error("GameDistribution release is blocked: set the assigned game ID in platforms/web/gamedistribution/config.json. Never use a placeholder.");
}
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["branch", "--show-current"]) !== "deploy/gamedistribution" || git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("GameDistribution release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync("pnpm", ["build:gamedistribution"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditGameDistributionArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-gamedistribution.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("GameDistribution ZIP does not match the audited runtime inventory");
  }
  for (const row of report.files) {
    const bytes = execFileSync("unzip", ["-p", temporaryArchive, row.file], {maxBuffer: 32 * 1024 * 1024});
    if (digest(bytes) !== row.sha256) throw new Error(`GameDistribution ZIP bytes differ from audit: ${row.file}`);
  }
  const archive = await readFile(temporaryArchive);
  if (archive.byteLength >= 50_000_000) throw new Error("GameDistribution ZIP exceeds the project 50 MB package budget");
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  const manifest = {
    schemaVersion: 1, platform: "gamedistribution", artifact: "build-gamedistribution.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, sdkUrl: report.sdkUrl, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    gameId: report.gameId,
    sdkCapabilities: ["readiness", "ad-pause-resume", "interstitial-breaks"],
    validation: {types: true, content: true, locales: true, boundaries: true, artifact: true, testsRun: false, hostedPreview: false, sdkActivated: false},
    releaseBoundary: "Private portal upload, agreement acceptance, hosted SDK activation and GameDistribution review/publication remain outstanding.",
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
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-gamedistribution.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-gamedistribution.zip.manifest.json"));
  console.log(`GameDistribution immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Upload ${path.join(buildDirectory, "build-gamedistribution.zip")} through the approved developer portal.`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
