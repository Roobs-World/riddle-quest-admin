import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdir, mkdtemp, open, readFile, rm, writeFile} from "node:fs/promises";
import path from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {auditGameJoltArtifact} from "./audit-gamejolt-artifact.mjs";
import {checkGameJoltOnline} from "./check-gamejolt-online.mjs";

const args = process.argv.slice(2);
if (args.length > 1 || args.length && args[0] !== "--guest-preview") throw new Error("Unsupported release option");
const guestPreview = args[0] === "--guest-preview";
const root = fileURLToPath(new URL("../../../../", import.meta.url));
const git = args => execFileSync("git", args, {cwd: root, encoding: "utf8"}).trim();
if (git(["branch", "--show-current"]) !== "deploy/gamejolt") throw new Error("Release requires deploy/gamejolt");
const sourceCommit = git(["rev-parse", "HEAD"]);
const assertClean = () => {
  if (git(["rev-parse", "HEAD"]) !== sourceCommit || git(["status", "--porcelain", "--untracked-files=normal"])) {
    throw new Error("Release requires the same clean source commit throughout packaging");
  }
};
assertClean();
const configuration = guestPreview ? null : checkGameJoltOnline();
const directory = path.join(root, "platforms/web/gamejolt/build");
await mkdir(directory, {recursive: true});
const lock = await open(path.join(directory, "package.lock"), "wx", 0o600);
let temporary;
try {
  temporary = await mkdtemp(path.join(tmpdir(), "riddle-quest-gamejolt-package-"));
  const output = path.join(temporary, "dist");
  execFileSync("pnpm", ["build:gamejolt"], {cwd: root, stdio: "inherit", env: {...process.env, GAMEJOLT_BUILD_OUT_DIR: output}});
  assertClean();
  if (!guestPreview && JSON.stringify(checkGameJoltOnline()) !== JSON.stringify(configuration)) throw new Error("Configuration changed during packaging");
  const report = await auditGameJoltArtifact(output);
  const zip = path.join(temporary, "build-gamejolt.zip");
  execFileSync("zip", ["-qX", zip, ...report.files.map(row => row.file)], {cwd: output});
  const entries = execFileSync("unzip", ["-Z1", zip], {encoding: "utf8"}).trim().split("\n").sort();
  if (JSON.stringify(entries) !== JSON.stringify(report.files.map(row => row.file).sort())) throw new Error("ZIP inventory mismatch");
  const bytes = await readFile(zip);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const artifacts = path.join(directory, "receipts");
  await mkdir(artifacts, {recursive: true, mode: 0o700});
  const manifest = {schemaVersion: 1, target: "gamejolt", sourceCommit, sha256, archiveBytes: bytes.length,
    purpose: guestPreview ? "guest-preview-only" : "configured-online-candidate", configuration,
    files: report.files, contentSha256: report.contentSha256, dependencyEvidenceSha256: report.dependencyEvidenceSha256,
    providerApi: "Game Jolt 1.2, server-signed HTTPS POST", guestProgressImported: false,
    advertising: false, inGamePayments: false, hostedVerification: false, backendDeployed: false, published: false};
  assertClean();
  const archivePath = path.join(artifacts, `${sha256}.zip`);
  await writeFile(archivePath, bytes, {flag: "wx", mode: 0o400});
  await writeFile(path.join(artifacts, `${sha256}.json`), `${JSON.stringify(manifest, null, 2)}\n`, {flag: "wx", mode: 0o400});
  await writeFile(path.join(directory, guestPreview ? "build-gamejolt-guest-preview.zip" : "build-gamejolt.zip"), bytes);
  console.log(JSON.stringify({sourceCommit, sha256, archiveBytes: bytes.length, archivePath, purpose: manifest.purpose}, null, 2));
} finally {
  if (temporary) await rm(temporary, {recursive: true, force: true});
  await lock.close(); await rm(path.join(directory, "package.lock"));
}
