import assert from "node:assert/strict";
import {mkdtemp, readFile, rm, writeFile, chmod, symlink, mkdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";
import test from "node:test";
import {loadDevvitCli, releaseEnvironment, sha256} from "./release/devvit-cli.mjs";
import {createTransportStage, safeArchivePath} from "./release/transport-stage.mjs";
import {verifyStage} from "./release/verify-stage.mjs";
import {assertNoUnresolvedTransport, readTransportRecords, validateReleaseVersion, withTransportLock, writeTransportRecord} from "./release/transport-journal.mjs";
import {parseTransportArguments} from "./release/reddit-transport.mjs";
import {readExactRemoteBundle, validateAssetOrigin, verifyRemoteAssets, verifyRemoteAssetSignatures, verifyRemoteBundle} from "./release/remote-proof.mjs";
import {allowedReviewSource} from "./release/source-export.mjs";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const cli = await loadDevvitCli(packageRoot);
const temporary = async context => {
  const directory = await mkdtemp(path.join(tmpdir(), "reddit-transport-test-"));
  context.after(() => rm(directory, {recursive: true, force: true}));
  return directory;
};
const fixture = async context => {
  const directory = await temporary(context);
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
  for (const args of [[], ["upload"], ["upload", "0.0.2", "a".repeat(64)], ["publish", "0.0.1.24", "a".repeat(64)], ["upload", "0.0.1.24", "a".repeat(64), "--bump", "patch"]]) assert.throws(() => parseTransportArguments(args));
  assert.equal(validateReleaseVersion("0.0.2", "publish"), "0.0.2");
  assert.equal(parseTransportArguments(["upload", "0.0.1.24", "a".repeat(64)]).action, "upload");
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

test("exact-version asset mappings must match provider signatures even when another origin serves candidate bytes", async context => {
  const {manifest} = await fixture(context);
  const bundle = {webviewAssets: Object.fromEntries(manifest.client.map(file => [file.path, `exact-version/${file.path}`]))};
  let statuses = manifest.client.map(file => ({filePath: file.path, isNew: false, existingMediaId: bundle.webviewAssets[file.path]}));
  const fakeCli = {clients: {createAppClient: () => ({CheckIfMediaExists: async ({slug, signatures}) => {
    assert.equal(slug, "riddle-quest");
    assert.deepEqual(signatures, manifest.client.map(file => ({filePath: file.path, size: file.bytes, hash: file.sha256, isWebviewAsset: true})));
    return {statuses};
  }})}};
  assert.equal((await verifyRemoteAssetSignatures({cli: fakeCli, bundle, manifest})).providerAssetSignaturesVerified, 3);
  statuses[0].existingMediaId = `older-version/${statuses[0].filePath}`;
  await assert.rejects(verifyRemoteAssetSignatures({cli: fakeCli, bundle, manifest}), /signature/u);
  statuses = [statuses[1], statuses[1], statuses[2]];
  await assert.rejects(verifyRemoteAssetSignatures({cli: fakeCli, bundle, manifest}), /inventory/u);
});

test("source review includes shared production code and excludes backend, credentials, and private outputs", () => {
  for (const file of ["src/gameplay/controllers/GameEngine.ts", "platforms/web/reddit/src/server/index.ts", "pnpm-lock.yaml", "platforms/web/reddit/devvit.json", "licenses/three.txt", "scripts/web/generate-third-party-licenses.mjs"]) assert.equal(allowedReviewSource(file), true, file);
  for (const file of ["firebase-functions/src/index.ts", "platforms/web/reddit/server/index.ts", "platforms/web/reddit/.env.production", "platforms/web/reddit/build/.reddit-release-receipts/token.json", "platforms/web/reddit/node_modules/secret.txt", "config/service-account.json"]) assert.equal(allowedReviewSource(file), false, file);
});
