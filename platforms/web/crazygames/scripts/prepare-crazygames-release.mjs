import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {chmod, copyFile, mkdir, mkdtemp, open, readFile, rename, rm, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {auditCrazyGamesArtifact} from "./audit-crazygames-artifact.mjs";
import {checkCrazyGamesLeaderboard} from "./check-crazygames-leaderboard.mjs";
import {checkCrazyGamesOnline} from "./check-crazygames-online.mjs";

const args = process.argv.slice(2);
if (args.length > 1 || args.length === 1 && args[0] !== "--portal-bootstrap") throw new Error("Unsupported CrazyGames packaging option");
const portalBootstrap = args[0] === "--portal-bootstrap";
const artifactName = portalBootstrap ? "build-crazygames-portal-setup.zip" : "build-crazygames.zip";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const buildDirectory = path.join(repository, "platforms/web/crazygames/build");
const receipts = path.join(buildDirectory, ".crazygames-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const digest = value => createHash("sha256").update(value).digest("hex");
if (git(["branch", "--show-current"]) !== "deploy/crazygames") throw new Error("CrazyGames release requires the deploy/crazygames branch");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertCleanSource = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("CrazyGames release requires the same clean source commit throughout packaging");
  }
};
assertCleanSource();
const online = checkCrazyGamesOnline({portalBootstrap});
const assertSameConfiguration = () => {
  if (JSON.stringify(checkCrazyGamesOnline({portalBootstrap})) !== JSON.stringify(online)) {
    throw new Error("CrazyGames public configuration changed during packaging");
  }
};
await checkCrazyGamesLeaderboard();
await mkdir(receipts, {recursive: true, mode: 0o700});
const lockFile = path.join(receipts, "package.lock");
const lock = await open(lockFile, "wx", 0o600);
let temporary;
try {
  await lock.writeFile(JSON.stringify({pid: process.pid, sourceCommit, startedAt: new Date().toISOString()}));
  const candidateDirectory = path.join(buildDirectory, "candidates", sourceCommit);
  const uploadDirectory = path.join(candidateDirectory, "dist");
  const sealFile = path.join(candidateDirectory, "candidate.json");
  await mkdir(path.dirname(candidateDirectory), {recursive: true});
  let created = false;
  try { await mkdir(candidateDirectory); created = true; }
  catch (error) { if (error.code !== "EEXIST") throw error; }
  if (created) {
    try {
      execFileSync("pnpm", ["build:crazygames"], {cwd: repository, stdio: "inherit",
        env: {...process.env, CRAZYGAMES_BUILD_OUT_DIR: uploadDirectory}});
      assertCleanSource();
      assertSameConfiguration();
      const candidate = await auditCrazyGamesArtifact(uploadDirectory);
      await writeFile(sealFile, `${JSON.stringify({sourceCommit, files: candidate.files,
        online, dependencyEvidenceSha256: candidate.dependencyEvidenceSha256}, null, 2)}\n`, {flag: "wx", mode: 0o400});
      for (const {file} of candidate.files) await chmod(path.join(uploadDirectory, file), 0o444);
    } catch (error) {
      // Only this invocation's failed candidate is removed. Earlier uploads and receipts are untouched.
      await rm(candidateDirectory, {recursive: true, force: true});
      throw error;
    }
  }
  assertCleanSource();
  assertSameConfiguration();
  const report = await auditCrazyGamesArtifact(uploadDirectory);
  const seal = JSON.parse(await readFile(sealFile, "utf8"));
  if (seal.sourceCommit !== sourceCommit || JSON.stringify(seal.files) !== JSON.stringify(report.files) ||
    JSON.stringify(seal.online) !== JSON.stringify(online) ||
    seal.dependencyEvidenceSha256 !== report.dependencyEvidenceSha256) {
    throw new Error("Retained CrazyGames candidate has changed; refusing to overwrite or package it");
  }
  temporary = await mkdtemp(path.join(buildDirectory, ".package-"));
  const temporaryArchive = path.join(temporary, artifactName);
  execFileSync("zip", ["-qX", temporaryArchive, ...report.files.map(({file}) => file)], {cwd: report.root});
  const entries = execFileSync("unzip", ["-Z1", temporaryArchive], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(({file}) => file).sort())) {
    throw new Error("CrazyGames ZIP does not match the audited runtime inventory");
  }
  const archive = await readFile(temporaryArchive);
  if (archive.byteLength > 250_000_000) throw new Error("CrazyGames ZIP exceeds the 250 MB upload limit");
  const sha256 = digest(archive);
  const immutableArchive = path.join(receipts, `artifact-${sha256}.zip`);
  try { await writeFile(immutableArchive, archive, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || digest(await readFile(immutableArchive)) !== sha256) throw error;
  }
  const manifest = {
    schemaVersion: 1, platform: "crazygames", artifact: artifactName, sourceCommit,
    purpose: portalBootstrap ? "portal-setup-only" : "online-release-candidate", online,
    sha256, archiveBytes: archive.byteLength, entrypoint: "index.html", files: report.files,
    runtimeBytes: report.totalBytes, sdkUrl: report.sdkUrl, contentSha256: report.contentSha256,
    dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    uploadDirectory: path.relative(repository, uploadDirectory).replaceAll("\\", "/"),
    sdkVersion: 3, progressSave: "SDK Data guest saves; server authority and scoped SDK Data recovery for verified accounts",
    modes: ["classic", "daily", "online-multiplayer"],
    monetization: {provider: "CrazyGames SDK", formats: ["midgame", "rewarded", "responsive-banner"],
      basicLaunchAds: false, reward: "guest same-round saved hint or configured server-bounded extra attempt after adFinished; never browser-granted currency"},
    leaderboard: report.leaderboard,
    social: {friends: "SDK listFriends, signed-in menu only", multiplayer: "server-scoped live/recorded races, native rooms and invitation links; hosted verification pending"},
    commerce: {integration: "native Store and verified Xsolla fulfillment", providerActivationVerified: false},
    validation: {types: true, content: true, artifact: true, hostedPreview: false},
    releaseBoundary: portalBootstrap
      ? "Setup upload only to obtain the actual game ID and hosting origin. Signed-in online play is unavailable; never submit this artifact as the completed multiplayer release."
      : "Backend deployment, exact hosted account/multiplayer verification, Store activation and CrazyGames review/selection remain outstanding. Basic Launch does not monetize ads.",
  };
  const manifestBytes = `${JSON.stringify(manifest, null, 2)}\n`;
  const receiptFile = path.join(receipts, `artifact-${sha256}.json`);
  try { await writeFile(receiptFile, manifestBytes, {flag: "wx", mode: 0o400}); }
  catch (error) {
    if (error.code !== "EEXIST" || await readFile(receiptFile, "utf8") !== manifestBytes) throw error;
  }
  assertCleanSource();
  assertSameConfiguration();
  await copyFile(immutableArchive, path.join(temporary, "latest.zip"));
  await writeFile(path.join(temporary, "latest.json"), manifestBytes);
  await rename(path.join(temporary, "latest.zip"), path.join(buildDirectory, artifactName));
  await rename(path.join(temporary, "latest.json"), path.join(buildDirectory, `${artifactName}.manifest.json`));
  console.log(`CrazyGames immutable handoff: ${archive.byteLength} bytes / ${entries.length} files / sha256 ${sha256}`);
  console.log(`Source: ${sourceCommit}. Select the retained folder ${uploadDirectory} in the approved developer portal; the portal does not accept ZIP uploads.`);
  if (portalBootstrap) console.log("SETUP ONLY: obtain the game ID and iframe origin, configure and deploy the backend, then build a new release candidate. Do not submit this artifact for review.");
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close();
  await rm(lockFile);
}
