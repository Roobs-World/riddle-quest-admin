import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditItchArtifact} from "./audit-itch-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/itch/build");
const receipts = path.join(buildDirectory, ".itch-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "itch-release") throw new Error("itch.io release requires the itch-release branch");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("itch.io release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync("pnpm", ["build:itch"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditItchArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-itch.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("itch.io ZIP does not match the audited runtime inventory");
  }
  const archive = await readFile(temporaryArchive);
  if (archive.byteLength > 500_000_000) throw new Error("itch.io ZIP exceeds the conservative 500 MB archive limit");
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  // Inspect the immutable archive itself: audited source files may change while ZIP reads them.
  const immutableEntries = execFileSync("unzip", ["-Z1", immutableArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(immutableEntries) !== JSON.stringify(entries)) {
    throw new Error("itch.io immutable ZIP inventory differs from the audited archive");
  }
  for (const {file, sha256: expectedHash} of report.files) {
    if (path.isAbsolute(file) || file.startsWith("-") || file.split("/").some(part => !part || part.startsWith(".")) ||
        /[\\\u0000-\u001f*?\[\]]/u.test(file)) {
      throw new Error(`Unsafe itch.io ZIP entry: ${file}`);
    }
    const archivedBytes = execFileSync("unzip", ["-p", immutableArchive, file], {maxBuffer: 200_000_001});
    if (archivedBytes.byteLength > 200_000_000 || digest(archivedBytes) !== expectedHash) {
      throw new Error(`itch.io ZIP bytes differ from the audited runtime: ${file}`);
    }
  }
  if (digest(await readFile(immutableArchive)) !== sha256) {
    throw new Error("itch.io immutable ZIP changed during entry verification");
  }
  const manifest = {
    schemaVersion: 1, platform: "itch", artifact: "build-itch.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, providerSdk: "none", contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    limits: {files: 1000, pathCharacters: 240, totalBytes: 500_000_000, fileBytes: 200_000_000},
    validation: {types: true, content: true, artifact: true, archiveEntries: true, hostedPreview: false},
    releaseBoundary: "Authenticated upload, hosted gameplay verification and public project visibility remain outstanding.",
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
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-itch.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-itch.zip.manifest.json"));
  console.log(`itch.io immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Upload ${path.join(buildDirectory, "build-itch.zip")} as an HTML game in the itch.io project.`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
