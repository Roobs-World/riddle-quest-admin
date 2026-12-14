import {parseNewgroundsConfig, assertNewgroundsReleaseConfig} from "../src/newgroundsConfig.ts";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditNewgroundsArtifact} from "./audit-newgrounds-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/newgrounds/build");
const receipts = path.join(buildDirectory, ".newgrounds-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/newgrounds") throw new Error("Newgrounds release requires deploy/newgrounds");
const configuration = parseNewgroundsConfig(JSON.parse(await readFile(new URL("../newgrounds.config.json", import.meta.url), "utf8")));
assertNewgroundsReleaseConfig(configuration);
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("Newgrounds release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync("pnpm", ["build:newgrounds"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditNewgroundsArtifact();
  if (!report.configurationReady) throw new Error("Newgrounds artifact has incomplete API configuration");
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-newgrounds.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("Newgrounds ZIP does not match the audited runtime inventory");
  }
  for (const file of report.files) {
    const archivedBytes = execFileSync("unzip", ["-p", temporaryArchive, file.file], {maxBuffer: 20_000_000});
    if (digest(archivedBytes) !== file.sha256) throw new Error(`Newgrounds ZIP bytes differ from the audited artifact: ${file.file}`);
  }
  const archive = await readFile(temporaryArchive);
  if (archive.byteLength >= 20_000_000) throw new Error("Newgrounds ZIP exceeds its reviewed 20 MB budget");
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  const manifest = {
    schemaVersion: 1, platform: "newgrounds", artifact: "build-newgrounds.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, sdkUrl: report.sdkUrl, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    configuration,
    validation: {types: true, content: true, artifact: true, hostedPreview: false},
    releaseBoundary: "Private portal upload, Passport/cloud save/medal/score verification, and Newgrounds review/publication remain outstanding.",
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
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-newgrounds.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-newgrounds.zip.manifest.json"));
  console.log(`Newgrounds immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Upload ${path.join(buildDirectory, "build-newgrounds.zip")} through the approved developer portal.`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
