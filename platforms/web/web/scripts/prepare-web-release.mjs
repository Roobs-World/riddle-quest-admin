import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditWebArtifact} from "./audit-web-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const targetDirectory = path.join(repository, "platforms/web/web");
const buildDirectory = path.join(targetDirectory, "build");
const receipts = path.join(buildDirectory, ".web-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/web") throw new Error("Standalone web release requires deploy/web");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("Standalone web packaging requires the same clean source commit throughout");
  }
};
const immutableWrite = async (file, bytes) => {
  try { await writeFile(file, bytes, {flag: "wx", mode: 0o400}); }
  catch (error) { if (error.code !== "EEXIST" || digest(await readFile(file)) !== digest(bytes)) throw error; }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync(process.execPath, ["platforms/web/web/scripts/build-web.mjs"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditWebArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-web.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("Standalone web ZIP does not match audited runtime inventory");
  }
  for (const {file, sha256} of report.files) {
    if (digest(execFileSync("unzip", ["-p", temporaryArchive, file], {maxBuffer: 30_000_000})) !== sha256) throw new Error(`ZIP entry bytes differ: ${file}`);
  }
  const archive = await readFile(temporaryArchive);
  if (archive.byteLength > 30_000_000) throw new Error("Standalone web ZIP exceeds the 30 MB project budget");
  const sha256 = digest(archive);
  const manifest = {
    schemaVersion: 1, artifact: "build-web.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    platform: "web", adConfiguration: report.platform, onlineConfiguration: report.online,
    scope: report.online.identity === "configured" ? "Configured Google identity and canonical hosted gameplay/multiplayer; Stripe requires actual server catalog/credentials" : "Guest Classic/Daily playable; hosted Google/Firebase/Stripe modules are configuration-gated and inactive",
    validation: {types: true, content: true, artifact: true, zipEntriesAndBytes: true, hostedPreview: false},
    releaseBoundary: "Google/Firebase identity, multiplayer rollout and Stripe server configuration/hosted verification are independent activation gates. Public static-host deployment and exact hosted-build verification remain outstanding. Google H5 advertising is separately approval and consent gated.",
  };
  const manifestBytes = `${JSON.stringify(manifest, null, 2)}\n`;
  const candidateSha256 = digest(manifestBytes);
  await immutableWrite(path.join(receipts, `artifact-${sha256}.zip`), archive);
  await immutableWrite(path.join(receipts, `candidate-${candidateSha256}.json`), manifestBytes);
  assertCleanSource();
  await copyFile(path.join(receipts, `artifact-${sha256}.zip`), path.join(temporary, "latest.zip"));
  await writeFile(path.join(temporary, "latest.json"), manifestBytes);
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-web.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-web.zip.manifest.json"));
  console.log(`Standalone web immutable candidate ${candidateSha256}`);
  console.log(`ZIP: ${sha256} / ${archive.byteLength} bytes / ${entries.length} files. Source: ${sourceCommit}`);
  console.log(`Deploy only the audited runtime directory: ${report.root}`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
