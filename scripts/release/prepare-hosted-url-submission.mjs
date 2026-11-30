import {createHash} from "node:crypto";
import {mkdir, readFile, writeFile} from "node:fs/promises";
import {getReleaseDefinition} from "./release-registry.mjs";

const target = process.argv[2];
if (!target || !/^[a-z][a-z0-9-]*$/u.test(target)) throw new Error("Provide a release target");
const root = new URL("../../", import.meta.url);
const definition = getReleaseDefinition(target);
if (definition.delivery !== "hosted-url" || definition.platformApi?.status !== "not-required") {
  throw new Error("An official no-runtime-SDK hosted-URL contract is required");
}
const selection = JSON.parse(await readFile(new URL(`platforms/web/${target}/hosted-release.json`, root), "utf8"));
const playable = new URL(selection.publicUrl);
if (playable.protocol !== "https:" || playable.username || playable.password || playable.search || playable.hash) {
  throw new Error("The selected playable must be a plain public HTTPS URL");
}
if (!/^[a-f0-9]{40}$/u.test(selection.runtimeSourceCommit) || !selection.files?.length || selection.ads !== "disabled") {
  throw new Error("The hosted release must pin its source, files and disabled advertising");
}
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
async function download(url, expectedBytes, expectedHash) {
  const response = await fetch(url, {redirect: "error", signal: AbortSignal.timeout(25_000)});
  if (!response.ok) throw new Error(`HTTP ${response.status} from ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length !== expectedBytes || sha256(bytes) !== expectedHash) throw new Error(`Hosted bytes changed: ${url}`);
  return {response, bytes};
}
function assertFraming(response) {
  if (response.headers.get("x-frame-options") || /(?:^|;)\s*frame-ancestors\s/iu.test(response.headers.get("content-security-policy") ?? "")) {
    throw new Error("Hosted framing policy requires review before another submission");
  }
}
const entry = selection.files.find(row => row.file === "index.html");
if (!entry || new Set(selection.files.map(row => row.file)).size !== selection.files.length) throw new Error("Invalid runtime inventory");
const page = await download(playable, entry.bytes, entry.sha256);
assertFraming(page.response);
const files = await Promise.all(selection.files.map(async expected => {
  if (!/^[a-zA-Z0-9_./-]+$/u.test(expected.file) || expected.file.split("/").some(part => !part || part === "." || part === "..") ||
      !/^[a-f0-9]{64}$/u.test(expected.sha256) || !Number.isSafeInteger(expected.bytes) || expected.bytes < 1) {
    throw new Error("Invalid selected runtime file");
  }
  const url = new URL(expected.file, playable);
  if (url.origin !== playable.origin) throw new Error("Runtime file leaves the selected origin");
  const {response, bytes} = await download(url, expected.bytes, expected.sha256);
  if (expected.file === "index.html") assertFraming(response);
  if (expected.file === "web-platform-manifest.json" && JSON.parse(bytes.toString()).ads !== "disabled") {
    throw new Error("The hosted runtime no longer declares advertising disabled");
  }
  return {...expected, url: url.href, status: response.status};
}));
const cover = await download(selection.cover.url, selection.cover.bytes, selection.cover.sha256);
if (!cover.response.headers.get("content-type")?.startsWith("image/")) throw new Error("The cover must be an image");
const output = new URL(`platforms/web/${target}/build/`, root);
await mkdir(output, {recursive: true});
const report = {
  schemaVersion: 1, target, verifiedAt: new Date().toISOString(), publicUrl: selection.publicUrl,
  runtimeSourceCommit: selection.runtimeSourceCommit, sourceEvidenceCommit: selection.sourceEvidenceCommit,
  deploymentId: selection.deploymentId, fileCount: files.length, runtimeBytes: files.reduce((sum, file) => sum + file.bytes, 0),
  allExact: true, framingHeaders: {xFrameOptions: null, frameAncestors: null}, ads: "disabled", files,
  cover: selection.cover, submission: selection.submission,
  scope: "Read-only HTTPS bytes and framing headers; no browser gameplay, destination submission or public listing is implied.",
};
await writeFile(new URL("hosted-submission.json", output), `${JSON.stringify(report, null, 2)}\n`);
console.log(`Prepared ${target} hosted submission: ${files.length} exact files, ad-free runtime and verified cover. No form was submitted.`);
