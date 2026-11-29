import {execFile, execFileSync} from "node:child_process";
import {promisify} from "node:util";
import {readFile, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {verifyGatedRedditArtifact, verifyRedditHandoff} from "../reddit-release-artifact.mjs";
import {assertDevvitReleaseAccount, loadDevvitCli, releaseEnvironment, sha256} from "./devvit-cli.mjs";
import {createTransportStage} from "./transport-stage.mjs";
import {exportReviewedSource} from "./source-export.mjs";
import {assertNoUnresolvedLegacyPlaytests, assertNoUnresolvedTransport, readTransportRecords, validateReleaseVersion, withTransportLock, writeTransportRecord} from "./transport-journal.mjs";
import {proveRemoteVersionAbsent, readExactRemoteBundle, validateAssetOrigin, validateHostObservation, verifyObservedInstallation, verifyRemoteAssets, verifyRemoteAssetSignatures, verifyRemoteBundle} from "./remote-proof.mjs";
import {verifyStage} from "./verify-stage.mjs";
import {assertPublicAcceptance} from "./public-acceptance.mjs";
import {assertReviewSubmission} from "./review-submission.mjs";

const execute = promisify(execFile);
const packageRoot = fileURLToPath(new URL("../..", import.meta.url));
const repository = path.resolve(packageRoot, "../../..");
const receipts = path.join(packageRoot, "build/.reddit-release-receipts");
const git = args => execFileSync("git", args, {cwd: repository, encoding: "utf8"}).trim();

export function parseTransportArguments(args) {
  const [action, version, archiveSha256, ...options] = args;
  if (!["upload", "publish", "submit-review", "verify", "resolve-absent"].includes(action) || !version || !/^[0-9a-f]{64}$/u.test(archiveSha256 ?? "")) throw new Error("Usage: reddit-transport.mjs upload|publish|submit-review|verify|resolve-absent <explicit-version> <candidate-sha256> [--host-observation <file>] [--asset-origin <observed-origin>]. First run pnpm release:reddit.");
  if (["upload", "publish", "submit-review"].includes(action)) validateReleaseVersion(version, action);
  else validateReleaseVersion(version, version.split(".").length === 4 ? "upload" : "publish");
  let assetOrigin;
  let hostObservation;
  const seen = new Set();
  for (let index = 0; index < options.length; index += 2) {
    const flag = options[index];
    const value = options[index + 1];
    if (action !== "verify" || !["--asset-origin", "--host-observation"].includes(flag) || !value || seen.has(flag)) throw new Error("Unsupported release options");
    seen.add(flag);
    if (flag === "--asset-origin") assetOrigin = validateAssetOrigin(value);
    else hostObservation = path.resolve(value);
  }
  if (action === "verify" && !hostObservation) throw new Error("Verification needs a retained canonical-post host observation");
  return {action, version, archiveSha256, assetOrigin, hostObservation};
}

async function verifyAttempt({version, archiveSha256, assetOrigin, hostObservation}, cli) {
  const row = readTransportRecords(receipts).get(version);
  if (!row?.attempt || row.attempt.archiveSha256 !== archiveSha256) throw new Error("No matching retained Reddit transmission attempt");
  if (row.verified || row.resolution) throw new Error("Exact Reddit transmission is already settled");
  const manifest = await verifyStage(row.attempt.stage);
  if (manifest.version !== version || manifest.archiveSha256 !== archiveSha256 || manifest.sourceCommit !== row.attempt.sourceCommit) throw new Error("Transport proof does not match the retained candidate identity");
  if (sha256(JSON.stringify(manifest)) !== row.attempt.manifestSha256) throw new Error("Retained transport manifest changed");
  if (JSON.stringify(cli.toolchain) !== JSON.stringify(manifest.toolchain)) throw new Error("Installed CLI changed after transmission");
  const observationContents = await readFile(hostObservation);
  const hostBinding = validateHostObservation(JSON.parse(observationContents.toString("utf8")), {manifest, assetOrigin});
  const {appVersion, bundle} = await readExactRemoteBundle(cli, version);
  const serverProof = verifyRemoteBundle({bundle, manifest});
  const installationProof = await verifyObservedInstallation({cli, binding: hostBinding, appId: row.attempt.appId, appVersion});
  const assetSignatures = await verifyRemoteAssetSignatures({cli, manifest});
  const clientProof = await verifyRemoteAssets({manifest, assetOrigin: hostBinding.assetOrigin});
  const proof = {...row.attempt, status: "accepted", verifiedAt: new Date().toISOString(), remoteVersionId: appVersion.id,
    buildStatus: "READY", visibility: appVersion.visibility, ...serverProof, ...assetSignatures, ...clientProof, ...installationProof,
    versionOriginBinding: "observed-canonical-post-after-exact-install", hostObservationSha256: sha256(observationContents),
    hostObservation: hostBinding.observation};
  writeTransportRecord(path.join(receipts, `transport-verified-${version}.json`), proof);
  return proof;
}

export async function resolveAbsentAttempt({version, archiveSha256}, cli, directory = receipts) {
  const row = readTransportRecords(directory).get(version);
  if (!row?.attempt || row.attempt.archiveSha256 !== archiveSha256 || row.outcome?.status !== "ambiguous" || row.verified || row.resolution) throw new Error("Absence resolution requires one matching unresolved ambiguous attempt");
  const absence = await proveRemoteVersionAbsent({cli, version, appId: row.attempt.appId});
  const resolution = {...row.attempt, status: "confirmed-absent", resolvedAt: new Date().toISOString(), absence};
  writeTransportRecord(path.join(directory, `transport-resolution-${version}.json`), resolution);
  return resolution;
}

/** Only an explicit candidate hash/version can reach the official CLI, once. */
export async function runRedditTransport(args) {
  const request = parseTransportArguments(args);
  const requestsPublication = ["publish", "submit-review"].includes(request.action);
  const environment = releaseEnvironment();
  return withTransportLock(receipts, async () => {
    const cli = await loadDevvitCli(packageRoot);
    if (request.action === "verify") return verifyAttempt(request, cli);
    if (request.action === "resolve-absent") return resolveAbsentAttempt(request, cli);
    assertNoUnresolvedTransport(receipts);
    const legacyVersions = assertNoUnresolvedLegacyPlaytests(receipts);
    if (legacyVersions.has(request.version)) throw new Error("Reddit version was already attempted by the legacy uploader");
    if (readTransportRecords(receipts).has(request.version)) throw new Error("Reddit version was already attempted");
    const commit = git(["rev-parse", "HEAD"]);
    const dirty = git(["status", "--porcelain", "--untracked-files=normal"]).length > 0;
    const {receipt} = await verifyGatedRedditArtifact({archivePath: path.join(packageRoot, "build/build-reddit.zip"),
      receiptPath: path.join(receipts, "gated-artifact.json"), sourceCommit: commit, sourceDirty: dirty});
    if (receipt.archive.sha256 !== request.archiveSha256) throw new Error("Requested hash is not the current gated Reddit candidate");
    const {archivePath, contents} = await verifyRedditHandoff(receipts, request.archiveSha256);
    const stage = await createTransportStage({directory: receipts, archivePath, contents, sourceCommit: commit,
      archiveSha256: request.archiveSha256, version: request.version, packageRoot, cli,
      ...(requestsPublication ? {sourceExport: destination => exportReviewedSource({repository, commit, destination})} : {})});
    const acceptance = request.action === "publish" ? await assertPublicAcceptance({config: stage.config, receipts,
      archiveSha256: request.archiveSha256, sourceCommit: commit}) : undefined;
    const account = await assertDevvitReleaseAccount(cli, stage.config.name, request.version, {publish: requestsPublication, payments: stage.config.permissions?.payments === true,
      domains: stage.config.permissions?.http?.domains ?? []});
    const reviewSubmission = request.action === "submit-review" ? await assertReviewSubmission({stage, cli, account}) : undefined;
    if (git(["rev-parse", "HEAD"]) !== commit || git(["status", "--porcelain", "--untracked-files=normal"])) throw new Error("Reviewed source changed before transmission");
    await verifyStage(stage.root);
    const base = {schemaVersion: 1, provider: "reddit", action: request.action, version: request.version,
      archiveSha256: request.archiveSha256, sourceCommit: commit, stage: stage.root, manifestSha256: sha256(JSON.stringify(stage.manifest)),
      appId: account.appId, accountPreflight: account, ...(acceptance ? {acceptance} : {}),
      ...(reviewSubmission ? {reviewSubmission} : {}), startedAt: new Date().toISOString()};
    writeTransportRecord(path.join(receipts, `transport-attempt-${request.version}.json`), base);
    let commandResult;
    try {
      commandResult = await execute(process.execPath, [cli.cliBin, requestsPublication ? "publish" : request.action, "--version", request.version,
        ...(requestsPublication ? ["--public"] : [])], {cwd: stage.root, env: {...environment,
          ...(requestsPublication ? {DEVVIT_ALLOW_SOURCE_UPLOAD: "1"} : {})}, timeout: 10 * 60_000, maxBuffer: 32 * 1024 * 1024});
      await writeFile(path.join(receipts, `cli-${request.version}.log`), `${commandResult.stdout}\n${commandResult.stderr}`, {flag: "wx", mode: 0o600});
      await verifyStage(stage.root);
    } catch (error) {
      writeTransportRecord(path.join(receipts, `transport-outcome-${request.version}.json`), {...base, status: "ambiguous", finishedAt: new Date().toISOString()});
      if (error.stdout || error.stderr) await writeFile(path.join(receipts, `cli-${request.version}.log`), `${error.stdout ?? ""}\n${error.stderr ?? ""}`, {flag: "wx", mode: 0o600}).catch(() => {});
      throw new Error(`Reddit ${request.version} transmission is uncertain; inspect that exact version. No retry is permitted.`, {cause: error});
    }
    const status = request.action === "submit-review" ? "awaiting-review-and-host-proof" : "awaiting-host-proof";
    writeTransportRecord(path.join(receipts, `transport-outcome-${request.version}.json`), {...base, status, finishedAt: new Date().toISOString()});
    return {version: request.version, status, archiveSha256: request.archiveSha256,
      ...(reviewSubmission ? {reviewSubmission} : {})};
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await runRedditTransport(process.argv.slice(2)))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
