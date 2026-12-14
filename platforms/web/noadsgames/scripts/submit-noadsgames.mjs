import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdir, open, readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const receipts = path.join(repository, "platforms/web/noadsgames/build/.noadsgames-release-receipts");
const endpoint = "https://noadsgames.org/api/publish-game.php";
const digest = value => createHash("sha256").update(value).digest("hex");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();
const [action, candidateSha256, confirmation, ...extra] = process.argv.slice(2);
if (!["inspect", "submit"].includes(action) || !/^[a-f0-9]{64}$/u.test(candidateSha256 ?? "") || extra.length ||
    (action === "inspect" && confirmation) || (action === "submit" && confirmation !== "--confirm-publishing-rights-and-ad-free-rules")) {
  throw new Error("Usage: submit-noadsgames.mjs inspect <candidate-sha256> | submit <candidate-sha256> --confirm-publishing-rights-and-ad-free-rules");
}
const manifestBytes = await readFile(path.join(receipts, `candidate-${candidateSha256}.json`));
if (digest(manifestBytes) !== candidateSha256) throw new Error("Candidate manifest hash mismatch");
const manifest = JSON.parse(manifestBytes);
if (manifest.schemaVersion !== 1 || manifest.platform !== "noadsgames" || manifest.endpoint !== endpoint || manifest.method !== "POST" ||
    !/^[a-f0-9]{64}$/u.test(manifest.sha256) || !/^[a-f0-9]{64}$/u.test(manifest.thumbnail?.sha256) ||
    manifest.thumbnail.file !== `cover-${manifest.thumbnail.sha256}.jpg`) throw new Error("Invalid NoAdsGames candidate");
const archive = await readFile(path.join(receipts, `artifact-${manifest.sha256}.zip`));
const thumbnail = await readFile(path.join(receipts, manifest.thumbnail.file));
if (digest(archive) !== manifest.sha256 || archive.byteLength !== manifest.archiveBytes || archive.byteLength > 50_000_000 ||
    digest(thumbnail) !== manifest.thumbnail.sha256 || thumbnail.byteLength !== manifest.thumbnail.bytes || thumbnail.byteLength > 3_000_000) throw new Error("Candidate payload changed");
const fieldNames = ["title", "developer_name", "email", "description", "instructions", "category", "monetization", "rights_confirmed", "rules_confirmed"];
if (JSON.stringify(Object.keys(manifest.fields).sort()) !== JSON.stringify([...fieldNames].sort()) ||
    fieldNames.some(key => typeof manifest.fields[key] !== "string" || !manifest.fields[key].trim()) ||
    manifest.fields.email !== "craigbeswetherick@gmail.com" || manifest.fields.monetization !== "None" ||
    manifest.fields.rights_confirmed !== "true" || manifest.fields.rules_confirmed !== "true") throw new Error("Unexpected submission metadata");
console.log(JSON.stringify({candidateSha256, ...manifest}, null, 2));
if (action === "inspect") process.exit(0);
if (git(["branch", "--show-current"]) !== "deploy/noadsgames" || git(["status", "--porcelain", "--untracked-files=normal"])) throw new Error("Submission requires clean deploy/noadsgames source");
git(["merge-base", "--is-ancestor", manifest.sourceCommit, "HEAD"]);
const changed = git(["diff", "--name-only", manifest.sourceCommit, "HEAD"]).split("\n").filter(Boolean);
if (changed.some(file => !file.startsWith("docs/noadsgames/") && file !== "docs/README.md")) throw new Error("Source changed since candidate build; prepare and inspect a new candidate");
const form = new FormData();
for (const key of fieldNames) form.set(key, manifest.fields[key]);
form.set("game_package", new Blob([archive], {type: "application/zip"}), "riddle-quest-noadsgames.zip");
form.set("thumbnail", new Blob([thumbnail], {type: "image/jpeg"}), "riddle-quest-gameplay.jpg");
await mkdir(receipts, {recursive: true, mode: 0o700});
const durableWrite = async (file, data) => {
  const handle = await open(file, "wx", 0o600);
  try { await handle.writeFile(JSON.stringify(data, null, 2) + "\n"); await handle.sync(); } finally { await handle.close(); }
  const directory = await open(receipts, "r");
  try { await directory.sync(); } finally { await directory.close(); }
};
const startedAt = new Date().toISOString();
// Never remove or retry this attempt automatically, even when the network outcome is unknown.
await durableWrite(path.join(receipts, "submission-attempt.json"), {schemaVersion: 1, candidateSha256, archiveSha256: manifest.sha256, sourceCommit: manifest.sourceCommit, endpoint, startedAt, state: "attempt-started-outcome-unknown"});
let outcome;
try {
  const response = await fetch(endpoint, {method: "POST", body: form, redirect: "manual", signal: AbortSignal.timeout(60_000), headers: {Accept: "application/json"}});
  const body = await response.text();
  outcome = {schemaVersion: 1, candidateSha256, startedAt, finishedAt: new Date().toISOString(), httpStatus: response.status,
    responseContentType: response.headers.get("content-type"), responseBody: body,
    state: response.status === 202 ? "accepted-for-review" : "response-requires-manual-review", public: false};
} catch (error) {
  outcome = {schemaVersion: 1, candidateSha256, startedAt, finishedAt: new Date().toISOString(), state: "outcome-unknown", error: String(error), public: false};
}
await durableWrite(path.join(receipts, "submission-outcome.json"), outcome);
console.log(JSON.stringify(outcome, null, 2));
console.log("Attempt retained. Do not retry automatically. HTTP 202 means queued review; inspect the response for the submission ID. Publication requires provider approval and observation of the exact hosted build.");
if (outcome.state !== "accepted-for-review") process.exitCode = 1;
