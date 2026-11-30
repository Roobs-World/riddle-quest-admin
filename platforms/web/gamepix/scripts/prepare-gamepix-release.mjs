import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditGamePixArtifact} from "./audit-gamepix-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/gamepix/build");
const receipts = path.join(buildDirectory, ".gamepix-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/gamepix") throw new Error("GamePix release requires the deploy/gamepix branch");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("GamePix release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync(process.execPath, ["platforms/web/gamepix/scripts/build-gamepix.mjs"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditGamePixArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-gamepix.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("GamePix ZIP does not match the audited runtime inventory");
  }
  for (const {file, sha256} of report.files) {
    const archived = execFileSync("unzip", ["-p", temporaryArchive, file], {maxBuffer: 12 * 1024 * 1024});
    if (digest(archived) !== sha256) throw new Error(`GamePix ZIP bytes differ from audited file: ${file}`);
  }
  assertCleanSource();
  const archive = await readFile(temporaryArchive);
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  const manifest = {
    schemaVersion: 1, platform: "gamepix", artifact: "build-gamepix.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, sdkUrl: report.sdkUrl, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    gameplaySignals: ["level_complete", "daily_complete", "level_failed", "riddle_skipped"],
    gameId: report.gameId, hostedBackendConfigured: report.hostedBackendConfigured, commerceEnabled: false,
    classification: report.hostedBackendConfigured ? "native-hosted-candidate" : "native-guest-preview-with-gated-hosted-code",
    hostedAcceptance: false,
    validation: {types: true, content: true, artifact: true, hostedPreview: false},
    releaseBoundary: "Account and game 1DE8SQ exist; icon and cover accepted. Backend deployment, verified token/origin acceptance, race rollout, native commerce contract, exact hosted verification, upload and provider review/publication remain outstanding.",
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
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-gamepix.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-gamepix.zip.manifest.json"));
  console.log(`GamePix immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Candidate ${path.join(buildDirectory, "build-gamepix.zip")}; hosted validation and provider review remain outstanding.`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
