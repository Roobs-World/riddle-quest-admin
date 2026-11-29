import assert from "node:assert/strict";
import {mkdtemp, readFile, rm, writeFile, chmod, symlink, mkdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import test from "node:test";
import {loadDevvitCli, releaseEnvironment, sha256} from "./release/devvit-cli.mjs";
import {createTransportStage, safeArchivePath} from "./release/transport-stage.mjs";
import {verifyStage} from "./release/verify-stage.mjs";
import {assertNoUnresolvedTransport, readTransportRecords, validateReleaseVersion, withTransportLock, writeTransportRecord} from "./release/transport-journal.mjs";
import {parseTransportArguments, resolveAbsentAttempt} from "./release/reddit-transport.mjs";
import {proveRemoteVersionAbsent, readExactRemoteBundle, validateAssetOrigin, validateHostObservation, verifyObservedInstallation, verifyRemoteAssets, verifyRemoteAssetSignatures, verifyRemoteBundle} from "./release/remote-proof.mjs";
import {allowedReviewSource} from "./release/source-export.mjs";
import {reviewSubmissionReport} from "./release/review-submission.mjs";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const cli = await loadDevvitCli(packageRoot);
const temporary = async (context, parent = tmpdir()) => {
  await mkdir(parent, {recursive: true});
  const directory = await mkdtemp(path.join(parent, "reddit-transport-test-"));
  context.after(() => rm(directory, {recursive: true, force: true}));
  return directory;
};
const fixture = async (context, parent) => {
  const directory = await temporary(context, parent);
  const zip = new cli.JSZip();
  zip.file("devvit.json", JSON.stringify({name: "riddle-quest", scripts: {build: "pnpm build"}, dev: {subreddit: "riddle_quest_dev"},
    post: {dir: "build/devvit/client"}, server: {dir: "build/devvit/server", entry: "index.cjs"}, permissions: {payments: false}}));
  zip.file("build/devvit/server/index.cjs", "module.exports = {reviewed: true};\n");
  zip.file("build/devvit/client/game.html", "<!doctype html><html><head></head><body>reviewed</body></html>");
  zip.file("build/devvit/client/splash.html", "<!doctype html><html><head></head><body>inline</body></html>");
  zip.file("build/devvit/client/app.js", "console.log('reviewed');\n");
  const contents = await zip.generateAsync({type: "nodebuffer"});
  const archivePath = path.join(directory, "candidate.zip");
  await writeFile(archivePath, contents);
  return createTransportStage({directory, archivePath, contents, sourceCommit: "a".repeat(40), archiveSha256: sha256(contents),
    version: "0.0.1.24", packageRoot, cli});
};

test("transport preserves reviewed runtime bytes and hashes normal official HTML injection", async context => {
  const stage = await fixture(context);
  const original = await readFile(path.join(stage.root, "build/devvit/client/game.html"));
  const expected = stage.manifest.client.find(file => file.path === "game.html");
  assert.notEqual(expected.sha256, sha256(original));
  const transformed = await cli.queryAssets(path.join(stage.root, "build/devvit/client"), [], "Client", "0.15.4", false);
  assert.match(Buffer.from(transformed.find(file => file.filePath === "game.html").contents).toString(), /devvit\.v1\.min\.js/u);
  assert.equal(expected.sha256, transformed.find(file => file.filePath === "game.html").hash);
  assert.equal(JSON.parse(await readFile(path.join(stage.root, "package.json"), "utf8")).scripts.build, "node verify-stage.mjs");
  assert.equal((await verifyStage(stage.root)).serverSha256, sha256("module.exports = {reviewed: true};\n"));
  await chmod(path.join(stage.root, "build/devvit/client/app.js"), 0o600);
  await writeFile(path.join(stage.root, "build/devvit/client/app.js"), "changed");
  await assert.rejects(verifyStage(stage.root), /Transport file changed/u);
});

test("the actual configured pnpm build only verifies the nested stage and never installs dependencies", async context => {
  const stage = await fixture(context, path.join(packageRoot, "build"));
  const moduleMetadata = [path.join(packageRoot, "node_modules/.modules.yaml"), path.resolve(packageRoot, "../../../node_modules/.modules.yaml")];
  const before = await Promise.all(moduleMetadata.map(file => readFile(file)));
  const result = execFileSync("pnpm", ["build"], {cwd: stage.root, env: releaseEnvironment(), encoding: "utf8", timeout: 30_000});
  assert.match(result, /Reviewed Reddit transport files verified; no application build performed/u);
  assert.doesNotMatch(result, /installing|downloaded|Packages:|Progress:|ignored builds/iu);
  assert.deepEqual(await verifyStage(stage.root), stage.manifest);
  assert.deepEqual(await Promise.all(moduleMetadata.map(file => readFile(file))), before);
  await assert.rejects(readFile(path.join(stage.root, "pnpm-lock.yaml")), {code: "ENOENT"});
});

test("stage verifier rejects added files and linked runtime entries", async context => {
  const stage = await fixture(context);
  const extra = path.join(stage.root, "unexpected.txt");
  await writeFile(extra, "unreviewed");
  await assert.rejects(verifyStage(stage.root), /Transport file changed/u);
  await rm(extra);
  await symlink("app.js", path.join(stage.root, "build/devvit/client/link.js"));
  await assert.rejects(verifyStage(stage.root), /Unsafe stage entry/u);
});

test("archive paths and release environment cannot change the reviewed target or disable host injection", () => {
  for (const value of ["../outside", "/tmp/outside", "build/../../outside", "C:/outside", "build\\outside"]) assert.throws(() => safeArchivePath(value), /Unsafe/u);
  assert.equal(safeArchivePath("build/devvit/client/app.js"), "build/devvit/client/app.js");
  for (const key of ["DEVVIT_APP_NAME", "DEVVIT_SUBREDDIT", "DEVVIT_SKIP_WEB_VIEW_SCRIPT_INJECTION", "REDDIT_ENVIRONMENT"]) assert.throws(() => releaseEnvironment({[key]: "override"}), /forbidden/u);
  assert.deepEqual(releaseEnvironment({PATH: "/bin", HOME: "/home/test", OPENAI_API_KEY: "secret"}), {PATH: "/bin", HOME: "/home/test"});
});

test("release dispatch requires a candidate hash and exact action-appropriate version", () => {
  for (const args of [[], ["upload"], ["upload", "0.0.2", "a".repeat(64)], ["publish", "0.0.1.24", "a".repeat(64)], ["submit-review", "0.0.1.24", "a".repeat(64)], ["upload", "0.0.1.24", "a".repeat(64), "--bump", "patch"]]) assert.throws(() => parseTransportArguments(args));
  assert.equal(validateReleaseVersion("0.0.2", "publish"), "0.0.2");
  assert.equal(parseTransportArguments(["upload", "0.0.1.24", "a".repeat(64)]).action, "upload");
  assert.equal(parseTransportArguments(["submit-review", "0.0.2", "a".repeat(64)]).action, "submit-review");
});

test("review submission records pending approvals without claiming hosted acceptance or public availability", () => {
  const request = {config: {name: "riddle-quest", permissions: {payments: false, http: {domains: ["www.roobsworld.com"]}}},
    account: {ownerVerified: true, fetchApprovalObservedAt: "2026-11-29T14:35:00.000Z",
      configuredFetchDomains: [{domain: "www.roobsworld.com", requestedDomain: "roobsworld.com", status: "PENDING"}]},
    capabilities: [1], customPostCapability: 1, paymentsCapability: 2};
  const report = reviewSubmissionReport(request);
  assert.equal(report.requestedVisibility, "PUBLIC");
  assert.equal(report.hostedAcceptance, "not-asserted");
  assert.equal(report.publicAvailability, "not-established");
  assert.equal(report.paymentsEnabled, false);
  assert.deepEqual(report.fetchDomains, request.account.configuredFetchDomains);
  assert.ok(report.remaining.includes("Configured fetch-domain approval"));
  const approved = structuredClone(request);
  approved.account.configuredFetchDomains[0].status = "APPROVED";
  assert.ok(!reviewSubmissionReport(approved).remaining.includes("Configured fetch-domain approval"));
  for (const mutate of [
    value => {value.capabilities = [];},
    value => {value.capabilities.push(value.paymentsCapability);},
    value => {value.config.permissions.payments = true;},
    value => {value.config.name = "another-app";},
    value => {value.account.ownerVerified = false;},
    value => {value.account.configuredFetchDomains[0].status = "DENIED";},
    value => {value.account.configuredFetchDomains[0].status = "NOT_REPORTED";},
    value => {value.account.configuredFetchDomains[0].domain = "other.example";},
  ]) {const value = structuredClone(request); mutate(value); assert.throws(() => reviewSubmissionReport(value));}
});

test("a pending review submission retains the same unresolved transmission barrier", async context => {
  const directory = await temporary(context);
  const record = {schemaVersion: 1, provider: "reddit", action: "submit-review", version: "0.0.2", archiveSha256: "a".repeat(64)};
  writeTransportRecord(path.join(directory, "transport-attempt-0.0.2.json"), record);
  writeTransportRecord(path.join(directory, "transport-outcome-0.0.2.json"), {...record, status: "awaiting-review-and-host-proof"});
  assert.equal(readTransportRecords(directory).get("0.0.2").attempt.action, "submit-review");
  assert.throws(() => assertNoUnresolvedTransport(directory), /Unresolved/u);
  assert.throws(() => writeTransportRecord(path.join(directory, "transport-attempt-0.0.2.json"), record), {code: "EEXIST"});
});

test("an unresolved transmission blocks later transmissions and retains its evidence", async context => {
  const directory = await temporary(context);
  const record = {schemaVersion: 1, provider: "reddit", action: "upload", version: "0.0.1.24", archiveSha256: "a".repeat(64)};
  writeTransportRecord(path.join(directory, "transport-attempt-0.0.1.24.json"), record);
  assert.throws(() => assertNoUnresolvedTransport(directory), /Unresolved/u);
  assert.throws(() => writeTransportRecord(path.join(directory, "transport-attempt-0.0.1.24.json"), record), {code: "EEXIST"});
  writeTransportRecord(path.join(directory, "transport-verified-0.0.1.24.json"), {...record, status: "accepted"});
  assert.doesNotThrow(() => assertNoUnresolvedTransport(directory));
  assert.equal(readTransportRecords(directory).size, 1);
});

test("the shared lock prevents parallel release transmission paths", async context => {
  const directory = await temporary(context);
  let unlock;
  const first = withTransportLock(directory, () => new Promise(resolve => {unlock = resolve;}));
  await assert.rejects(withTransportLock(directory, () => assert.fail("must not enter")), {code: "EEXIST"});
  unlock();
  await first;
  await assert.doesNotReject(withTransportLock(directory, async () => {}));
});

test("remote proof requires exact provider server code, inventory, and transformed client bytes", async context => {
  const stage = await fixture(context);
  const {manifest} = stage;
  const bundle = {actor: {version: manifest.version}, server: {code: "module.exports = {reviewed: true};\n"},
    webviewAssets: Object.fromEntries(manifest.client.map(file => [file.path, `provider-id/${file.path}`]))};
  assert.equal(verifyRemoteBundle({bundle, manifest}).clientFiles, 3);
  assert.throws(() => verifyRemoteBundle({bundle: {...bundle, server: {code: "changed"}}, manifest}), /server/u);
  assert.throws(() => verifyRemoteBundle({bundle: {...bundle, webviewAssets: {}}, manifest}), /inventory/u);
  const assets = await cli.queryAssets(path.join(stage.root, "build/devvit/client"), [], "Client", "0.15.4", false);
  const fetcher = async (url, options) => {
    assert.equal(options.redirect, "error");
    return new Response(assets.find(asset => `/${asset.filePath}` === url.pathname).contents);
  };
  const assetOrigin = "https://riddle-quest-ue1-1-webview.devvit.net";
  assert.equal((await verifyRemoteAssets({manifest, assetOrigin, fetcher})).clientFiles, 3);
  await assert.rejects(verifyRemoteAssets({manifest, assetOrigin, fetcher: async () => new Response("wrong")}), /differs|differ/u);
  for (const origin of ["http://riddle-quest-ue1-1-webview.devvit.net", `${assetOrigin}/game.html?token=secret`, "https://evil.example"]) assert.throws(() => validateAssetOrigin(origin));
});

test("provider readback requires READY and extracts the documented FullAppVersionInfo field", async () => {
  const api = {GetBySlugAndVersionNumber: async () => ({appVersion: {id: "version-id", buildStatus: 1}}),
    GetAppVersionBundle: async () => ({actorBundles: [{actor: "main", bundle: {server: {code: "reviewed"}}}]})};
  const fakeCli = {clients: {createAppVersionClient: () => api}};
  assert.equal((await readExactRemoteBundle(fakeCli, "0.0.1.24")).bundle.server.code, "reviewed");
  api.GetBySlugAndVersionNumber = async () => ({appVersion: {id: "version-id", buildStatus: 0}});
  await assert.rejects(readExactRemoteBundle(fakeCli, "0.0.1.24"), /READY/u);
});

test("app media registry checks content existence without confusing record UUIDs with version asset paths", async context => {
  const {manifest} = await fixture(context);
  let statuses = manifest.client.map((file, index) => ({filePath: file.path, isNew: false, existingMediaId: `media-record-${index}`}));
  const fakeCli = {clients: {createAppClient: () => ({CheckIfMediaExists: async ({slug, signatures}) => {
    assert.equal(slug, "riddle-quest");
    assert.deepEqual(signatures, manifest.client.map(file => ({filePath: file.path, size: file.bytes, hash: file.sha256, isWebviewAsset: true})));
    return {statuses};
  }})}};
  const result = await verifyRemoteAssetSignatures({cli: fakeCli, manifest});
  assert.equal(result.appContentSignaturesVerified, 3);
  assert.equal(result.mediaRegistryEvidence, "supplemental-app-content-existence");
  statuses[0].isNew = true;
  await assert.rejects(verifyRemoteAssetSignatures({cli: fakeCli, manifest}), /absent/u);
  statuses = [statuses[1], statuses[1], statuses[2]];
  await assert.rejects(verifyRemoteAssetSignatures({cli: fakeCli, manifest}), /inventory/u);
});

const hostObservation = () => ({schemaVersion: 1, provider: "reddit", method: "canonical-reddit-post-iframe", appSlug: "riddle-quest",
  version: "0.0.1.25", observedAt: "2026-11-29T04:13:00.000Z", postUrl: "https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/riddle_quest/",
  iframeUrl: "https://riddle-quest-jkd778-0-0-1-25-webview.devvit.net/splash.html",
  previous: {version: "0.0.1.23", postUrl: "https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/riddle_quest/",
    iframeUrl: "https://riddle-quest-jkd778-0-0-1-23-webview.devvit.net/splash.html"}});

test("browser provenance binds the same canonical post and instance to the exact slug, version and origin", () => {
  const manifest = {version: "0.0.1.25", client: [{path: "splash.html"}, {path: "game.html"}]};
  const origin = "https://riddle-quest-jkd778-0-0-1-25-webview.devvit.net";
  assert.equal(validateHostObservation(hostObservation(), {manifest}).assetOrigin, origin);
  for (const mutate of [
    value => {value.appSlug = "another-app";},
    value => {value.version = "0.0.1.23";},
    value => {value.iframeUrl = value.previous.iframeUrl;},
    value => {value.iframeUrl = value.iframeUrl.replace("riddle-quest", "other-app");},
    value => {value.iframeUrl = value.iframeUrl.replace("jkd778", "different");},
    value => {value.iframeUrl += "?token=private";},
    value => {value.postUrl = value.postUrl.replace("www.reddit.com", "untrusted.example");},
    value => {value.previous.postUrl = value.postUrl.replace("1wita80", "different");},
    value => {delete value.previous;},
  ]) {const value = hostObservation(); mutate(value); assert.throws(() => validateHostObservation(value, {manifest}));}
  assert.throws(() => validateHostObservation(hostObservation(), {manifest, assetOrigin: origin.replace("25-", "23-")}), /origin/u);
  assert.throws(() => parseTransportArguments(["verify", "0.0.1.25", "a".repeat(64), "--asset-origin", origin]), /host observation/u);
  assert.equal(parseTransportArguments(["verify", "0.0.1.25", "a".repeat(64), "--host-observation", "observed.json"]).action, "verify");
});

test("browser observation also requires the exact active provider installation", async () => {
  const result = {app: {id: "app-id"}, appVersion: {id: "version25"}, installation: {id: "install-id", type: 1, appInstallState: 0, location: {name: "riddle_quest_dev"}}};
  const fakeCli = {clients: {createInstallationsClient: () => ({GetByAppNameAndInstallLocation: async request => {
    assert.deepEqual(request, {slug: "riddle-quest", type: 1, location: "r/riddle_quest_dev"}); return result;
  }})}};
  const args = {cli: fakeCli, binding: {subreddit: "riddle_quest_dev"}, appId: "app-id", appVersion: {id: "version25"}};
  assert.equal((await verifyObservedInstallation(args)).installationId, "install-id");
  result.appVersion.id = "version23";
  await assert.rejects(verifyObservedInstallation(args), /exact active/u);
  result.appVersion.id = "version25";
  result.installation.appInstallState = 1;
  await assert.rejects(verifyObservedInstallation(args), /exact active/u);
});

test("source review includes shared production code and excludes backend, credentials, and private outputs", () => {
  for (const file of ["src/gameplay/controllers/GameEngine.ts", "platforms/web/reddit/src/server/index.ts", "pnpm-lock.yaml", "platforms/web/reddit/devvit.json", "licenses/three.txt", "scripts/web/generate-third-party-licenses.mjs"]) assert.equal(allowedReviewSource(file), true, file);
  for (const file of ["firebase-functions/src/index.ts", "platforms/web/reddit/server/index.ts", "platforms/web/reddit/.env.production", "platforms/web/reddit/build/.reddit-release-receipts/token.json", "platforms/web/reddit/node_modules/secret.txt", "config/service-account.json"]) assert.equal(allowedReviewSource(file), false, file);
});

test("absence requires authoritative exact-version not_found plus matching app inventory, never a network failure", async () => {
  const version = "0.0.1.24";
  let error = Object.assign(new Error(`Unable to find version "${version}" of "riddle-quest"`), {code: "not_found"});
  let versions = [{majorVersion: 0, minorVersion: 0, patchVersion: 1, prereleaseVersion: 23}];
  let identity = "reviewed-owner";
  const fakeCli = {auth: {getAccessToken: async () => "test-token"}, user: {fetchUserDisplayName: async () => ({ok: true, value: identity})}, clients: {
    createAppVersionClient: () => ({GetBySlugAndVersionNumber: async request => {assert.equal(request.version, version); throw error;}}),
    createAppClient: () => ({GetBySlug: async ({offset, limit}) => ({app: {id: "reviewed-app", owner: {displayName: "reviewed-owner"}}, versions: versions.slice(offset, offset + limit)})}),
  }};
  const request = {cli: fakeCli, version, appId: "reviewed-app"};
  assert.equal((await proveRemoteVersionAbsent(request)).appList, "absent");
  await assert.rejects(proveRemoteVersionAbsent({...request, appId: "wrong-app"}), /inventory/u);
  identity = "another-account";
  await assert.rejects(proveRemoteVersionAbsent(request), /does not own/u);
  identity = "reviewed-owner";
  versions.push({majorVersion: 0, minorVersion: 0, patchVersion: 1, prereleaseVersion: 24});
  await assert.rejects(proveRemoteVersionAbsent(request), /still contains/u);
  for (const code of ["unavailable", "permission_denied", undefined]) {
    error = Object.assign(new Error(`Unable to find version "${version}" of "riddle-quest"`), {code});
    await assert.rejects(proveRemoteVersionAbsent(request), /authoritatively/u);
  }
});

test("confirmed absence preserves attempt and uncertainty, clears only the barrier, and permanently retains the attempted version", async context => {
  const directory = await temporary(context);
  const record = {schemaVersion: 1, provider: "reddit", action: "upload", version: "0.0.1.24", archiveSha256: "a".repeat(64), appId: "reviewed-app"};
  const attemptFile = path.join(directory, `transport-attempt-${record.version}.json`);
  const outcomeFile = path.join(directory, `transport-outcome-${record.version}.json`);
  writeTransportRecord(attemptFile, record);
  writeTransportRecord(outcomeFile, {...record, status: "ambiguous"});
  const before = await Promise.all([readFile(attemptFile), readFile(outcomeFile)]);
  const fakeCli = {auth: {getAccessToken: async () => "test-token"}, user: {fetchUserDisplayName: async () => ({ok: true, value: "reviewed-owner"})}, clients: {
    createAppVersionClient: () => ({GetBySlugAndVersionNumber: async () => {throw Object.assign(new Error(`Unable to find version "${record.version}" of "riddle-quest"`), {code: "not_found"});}}),
    createAppClient: () => ({GetBySlug: async () => ({app: {id: record.appId, owner: {displayName: "reviewed-owner"}}, versions: []})}),
  }};
  assert.throws(() => assertNoUnresolvedTransport(directory), /Unresolved/u);
  assert.equal((await resolveAbsentAttempt(record, fakeCli, directory)).status, "confirmed-absent");
  assert.doesNotThrow(() => assertNoUnresolvedTransport(directory));
  assert.equal(readTransportRecords(directory).has(record.version), true);
  assert.deepEqual(await Promise.all([readFile(attemptFile), readFile(outcomeFile)]), before);
  await assert.rejects(resolveAbsentAttempt(record, fakeCli, directory), /unresolved ambiguous/u);
});

test("absence inventory follows offsets until empty and rejects a later version or repeated page", async () => {
  const version = "0.0.1.24";
  const rows = Array.from({length: 120}, (_, index) => ({majorVersion: 0, minorVersion: 0, patchVersion: 2, prereleaseVersion: index + 1}));
  const offsets = [];
  let repeat = false;
  const fakeCli = {auth: {getAccessToken: async () => "test-token"}, user: {fetchUserDisplayName: async () => ({ok: true, value: "owner"})}, clients: {
    createAppVersionClient: () => ({GetBySlugAndVersionNumber: async () => {throw Object.assign(new Error(`Unable to find version "${version}" of "riddle-quest"`), {code: "not_found"});}}),
    createAppClient: () => ({GetBySlug: async ({offset, limit, hidePrereleaseVersions}) => {
      offsets.push(offset); assert.equal(limit, 100); assert.equal(hidePrereleaseVersions, false);
      return {app: {id: "app-id", owner: {displayName: "owner"}}, versions: rows.slice(repeat ? 0 : offset, (repeat ? 0 : offset) + 70)};
    }}),
  }};
  const args = {cli: fakeCli, version, appId: "app-id"};
  assert.equal((await proveRemoteVersionAbsent(args)).listedVersions, 120);
  assert.deepEqual(offsets, [0, 70, 120]);
  rows.push({majorVersion: 0, minorVersion: 0, patchVersion: 1, prereleaseVersion: 24});
  await assert.rejects(proveRemoteVersionAbsent(args), /still contains/u);
  repeat = true;
  await assert.rejects(proveRemoteVersionAbsent(args), /repeated/u);
});
