import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {copyFile, mkdir, mkdtemp, open, readFile, readdir, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditDiscordArtifact} from "./audit-discord.mjs";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/discord/build");
const receipts = path.join(buildDirectory, ".discord-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/discord") throw new Error("Discord release requires deploy/discord");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("Discord release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  execFileSync("pnpm", ["build:discord"], {cwd: repository, stdio: "inherit"});
  execFileSync("pnpm", ["--dir", "firebase-functions", "build"], {cwd: repository, stdio: "inherit"});
  assertCleanSource();
  const report = await auditDiscordArtifact();
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, "build-discord.zip");
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("Discord ZIP does not match the audited runtime inventory");
  }
  const archive = await readFile(temporaryArchive);
  if (archive.byteLength >= 100 * 1024 * 1024) throw new Error("Discord ZIP exceeds the local 100 MiB handoff budget");
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  const backendFiles = [];
  const backendRoot = path.join(repository, "firebase-functions/lib");
  const inventoryBackend = async directory => {
    for (const entry of await readdir(directory, {withFileTypes: true})) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await inventoryBackend(file);
      else if (entry.isFile()) {const bytes = await readFile(file); backendFiles.push({file: path.relative(backendRoot, file).replaceAll("\\", "/"), bytes: bytes.byteLength, sha256: digest(bytes)});}
      else throw new Error("Non-regular backend build output");
    }
  };
  await inventoryBackend(backendRoot); backendFiles.sort((a, b) => a.file.localeCompare(b.file));
  const manifest = {
    schemaVersion: 1, platform: "discord", artifact: "build-discord.zip", sourceCommit,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, sdk: report.sdk,
    backend: {files: backendFiles, manifestSha256: digest(JSON.stringify(backendFiles)), totalBytes: backendFiles.reduce((sum, row) => sum + row.bytes, 0)},
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    apis: ["ready", "authorize", "authenticate", "participants", "locale", "layout", "orientation", "thermal", "rich-presence", "invite", "shareLink", "getSkus", "getEntitlements", "startPurchase"],
    validation: {types: true, backendBuild: true, artifact: true, browser: false, device: false, hostedPreview: false},
    releaseBoundary: "Application/Bot/OAuth configuration, exact URL mappings, signed webhook enrollment, SKUs/monetization, hosted device acceptance and Discord discovery remain outstanding.",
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
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, "build-discord.zip"));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, "build-discord.zip.manifest.json"));
  console.log(`Discord immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Upload ${path.join(buildDirectory, "build-discord.zip")} to the Activity HTTPS host after application configuration; ZIP packaging is not a provider upload.`);
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
