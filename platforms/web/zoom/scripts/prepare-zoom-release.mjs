import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditZoomArtifact} from "./audit-zoom-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/zoom/build");
const receipts = path.join(buildDirectory, ".zoom-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/zoom") throw new Error("Zoom release requires the deploy/zoom branch");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["branch", "--show-current"]) !== "deploy/zoom" || git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("Zoom release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync("pnpm", ["build:zoom"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditZoomArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-zoom-app-review.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("Zoom ZIP does not match the audited runtime inventory");
  }
  for (const row of report.files) {
    const bytes = execFileSync("unzip", ["-p", temporaryArchive, row.file], {maxBuffer: 32 * 1024 * 1024});
    if (digest(bytes) !== row.sha256) throw new Error(`Zoom ZIP bytes do not match the audit: ${row.file}`);
  }
  const archive = await readFile(temporaryArchive);
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  const manifest = {
    schemaVersion: 1, platform: "zoom", artifact: "build-zoom-app-review.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, sdkVersion: report.sdkVersion, capabilities: report.capabilities, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    consumerSourceSha256: report.consumerSourceSha256,
    privateAppId: "S6FgQuAgTPOubPGuWfYdcw",
    persistence: "device-local only; no Zoom account or cloud save",
    validation: {types: true, content: true, locales: true, boundaries: true, artifact: true, testsRun: false, hostedPreview: false, nativeZoomAcceptance: false},
    releaseBoundary: "Private HTTPS hosting and app configuration, native Zoom acceptance, Marketplace agreement, review and publication remain outstanding.",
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
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-zoom-app-review.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-zoom-app-review.zip.manifest.json"));
  console.log(`Zoom immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Private candidate: ${path.join(buildDirectory, "build-zoom-app-review.zip")}. Hosting and native acceptance are separate.`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
