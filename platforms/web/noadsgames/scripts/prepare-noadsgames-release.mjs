import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditNoAdsGamesArtifact} from "./audit-noadsgames-artifact.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const targetDirectory = path.join(repository, "platforms/web/noadsgames");
const buildDirectory = path.join(targetDirectory, "build");
const receipts = path.join(buildDirectory, ".noadsgames-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/noadsgames") throw new Error("NoAdsGames release requires deploy/noadsgames");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("NoAdsGames packaging requires the same clean source commit throughout");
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
  execFileSync(process.execPath, ["platforms/web/noadsgames/scripts/build-noadsgames.mjs"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditNoAdsGamesArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-noadsgames.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("NoAdsGames ZIP does not match audited runtime inventory");
  }
  for (const {file, sha256} of report.files) {
    if (digest(execFileSync("unzip", ["-p", temporaryArchive, file])) !== sha256) throw new Error(`ZIP entry bytes differ: ${file}`);
  }
  const archive = await readFile(temporaryArchive);
  if (archive.byteLength > 50_000_000) throw new Error("NoAdsGames ZIP exceeds 50 MB");
  const sha256 = digest(archive);
  const thumbnail = await readFile(path.join(targetDirectory, "assets/gameplay-cover.jpg"));
  if (thumbnail.byteLength > 3_000_000 || thumbnail[0] !== 0xff || thumbnail[1] !== 0xd8 || thumbnail[2] !== 0xff) throw new Error("Cover must be a JPEG below 3 MB");
  const thumbnailSha256 = digest(thumbnail);
  const fields = JSON.parse(await readFile(path.join(targetDirectory, "submission.json"), "utf8"));
  if (fields.email !== "craigbeswetherick@gmail.com" || fields.category !== "Puzzle" || fields.description.length < 40 ||
      fields.monetization !== "None" || fields.rights_confirmed !== "true" || fields.rules_confirmed !== "true") throw new Error("Unexpected submission fields");
  const manifest = {
    schemaVersion: 1, platform: "noadsgames", artifact: "build-noadsgames.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    endpoint: "https://noadsgames.org/api/publish-game.php", method: "POST", contentType: "multipart/form-data",
    fields, thumbnail: {file: `cover-${thumbnailSha256}.jpg`, sha256: thumbnailSha256, bytes: thumbnail.byteLength, mimeType: "image/jpeg",
      provenance: "Unchanged docs/itch/evidence/hosted-classic-2026-11-30.jpg from itch-release 8d3d3ec49f0c36cd63441cdef67324284a3085da; shows same classic game with itch header, not captured on NoAdsGames."},
    platformApi: {runtime: "not-required", publisher: "documented-multipart-transport", source: "https://noadsgames.org/en/publish-game", checkedOn: "2026-11-30"},
    validation: {types: true, content: true, artifact: true, zipEntriesAndBytes: true, hostedPreview: false},
    releaseBoundary: "Explicit API submission, provider review and exact hosted-build verification remain outstanding. HTTP 202 is not publication.",
  };
  const manifestBytes = `${JSON.stringify(manifest, null, 2)}\n`;
  const candidateSha256 = digest(manifestBytes);
  await immutableWrite(path.join(receipts, `artifact-${sha256}.zip`), archive);
  await immutableWrite(path.join(receipts, `cover-${thumbnailSha256}.jpg`), thumbnail);
  await immutableWrite(path.join(receipts, `candidate-${candidateSha256}.json`), manifestBytes);
  assertCleanSource();
  await copyFile(path.join(receipts, `artifact-${sha256}.zip`), path.join(temporary, "latest.zip"));
  await writeFile(path.join(temporary, "latest.json"), manifestBytes);
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-noadsgames.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-noadsgames.zip.manifest.json"));
  console.log(`NoAdsGames immutable candidate ${candidateSha256}`);
  console.log(`ZIP: ${sha256} / ${archive.byteLength} bytes / ${entries.length} files. Source: ${sourceCommit}`);
  console.log(`Inspect: node platforms/web/noadsgames/scripts/submit-noadsgames.mjs inspect ${candidateSha256}`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
