import {createRequire} from "node:module";
import {readFile, realpath} from "node:fs/promises";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import path from "node:path";

export const pinnedDevvitVersion = "0.15.4";
export const sha256 = contents => createHash("sha256").update(contents).digest("hex");

/** Resolves the installed pinned CLI without downloading or changing dependencies. */
export async function loadDevvitCli(packageRoot) {
  const require = createRequire(await realpath(path.join(packageRoot, "node_modules/devvit/package.json")));
  const cliRoot = path.dirname(require.resolve("@devvit/cli/package.json"));
  const cliRequire = createRequire(path.join(cliRoot, "package.json"));
  const cliPackage = JSON.parse(await readFile(path.join(cliRoot, "package.json"), "utf8"));
  if (cliPackage.version !== pinnedDevvitVersion) throw new Error("Unreviewed Devvit CLI version");
  const toolchain = {};
  for (const name of ["commands/upload.js", "commands/publish.js", "util/AssetUploader.js", "util/AppVersionUploader.js", "util/Bundler.js", "util/getAppSourceZip.js"]) {
    toolchain[name] = sha256(await readFile(path.join(cliRoot, "dist", name)));
  }
  toolchain["@devvit/build-pack/ESBuildPack.js"] = sha256(await readFile(cliRequire.resolve("@devvit/build-pack/esbuild/ESBuildPack.js")));
  toolchain["pnpm-lock.yaml"] = sha256(await readFile(path.resolve(packageRoot, "../../../pnpm-lock.yaml")));
  const importCli = name => import(pathToFileURL(path.join(cliRoot, "dist", name)).href);
  const [{queryAssets}, clients, auth, user] = await Promise.all([
    importCli("util/AssetUploader.js"), importCli("util/clientGenerators.js"),
    importCli("util/auth.js"), importCli("util/r2Api/user.js"),
  ]);
  const {default: JSZip} = await import(pathToFileURL(cliRequire.resolve("jszip")).href);
  const buildPackRequire = createRequire(cliRequire.resolve("@devvit/build-pack/esbuild/ESBuildPack.js"));
  const {normalizeDomains: normalizeFetchDomains} = await import(pathToFileURL(buildPackRequire.resolve("@devvit/shared-types/fetch-domains.js")).href);
  return {cliRoot, cliBin: path.join(cliRoot, "bin/devvit.js"), toolchain, queryAssets, clients, auth, user, JSZip, normalizeFetchDomains};
}

/** Refuses hidden routing/injection overrides; authentication stays with the normal CLI store. */
export function releaseEnvironment(environment = process.env) {
  for (const key of Object.keys(environment)) {
    if (/^(?:DEVVIT|REDDIT)_/u.test(key) && !["DEVVIT_ALLOW_SOURCE_UPLOAD"].includes(key)) {
      throw new Error(`Release environment override is forbidden: ${key}`);
    }
  }
  const result = {};
  for (const key of ["PATH", "HOME", "USER", "LOGNAME", "SHELL", "LANG", "LC_ALL", "TMPDIR", "XDG_CONFIG_HOME", "XDG_CACHE_HOME", "TERM"]) {
    if (environment[key] !== undefined) result[key] = environment[key];
  }
  return result;
}

/** Reads only account ownership and normal publish prerequisites, never settings values. */
export async function assertDevvitReleaseAccount(cli, appName, version, {publish = false, payments = false, domains = []} = {}) {
  const token = await cli.auth.getAccessToken();
  if (!token) throw new Error("Sign in with the normal Devvit CLI before releasing");
  const [identity, app, account] = await Promise.all([
    cli.user.fetchUserDisplayName(token), cli.clients.createAppClient().GetBySlug({slug: appName}),
    cli.clients.createDeveloperAccountClient().GetUserAccountInfoIfExists({}),
  ]);
  if (!identity.ok || app.app?.owner?.displayName !== identity.value) throw new Error("Release account does not own the configured Reddit app");
  if (account.acceptedTermsVersion < account.currentTermsVersion) throw new Error("Developer terms need acceptance before release");
  if (!app.app?.defaultPlaytestSubredditId) throw new Error("Existing default playtest subreddit is required");
  const semver = row => [row.majorVersion, row.minorVersion, row.patchVersion, ...(row.prereleaseVersion === undefined ? [] : [row.prereleaseVersion])].join(".");
  if (app.versions.some(row => semver(row) === version)) throw new Error(`Reddit version ${version} already exists; do not reuse it`);
  if (publish && (!app.app.termsAndConditions || !app.app.privacyPolicy)) throw new Error("Normal Reddit publication requires linked Terms and Privacy");
  if (publish && payments) {
    const verification = await cli.clients.createDeveloperSettingsClient().GetPaymentsVerificationStatus({});
    if (verification.status !== 4) throw new Error("Normal Reddit payment verification has not succeeded");
  }
  const statuses = {0: "PENDING", 1: "APPROVED", 2: "DENIED"};
  const fetchRequests = (app.fetchDomainRequests ?? []).map(({domain, status, updatedAt}) => ({domain, status: statuses[status] ?? "UNKNOWN", updatedAt}));
  return {appId: app.app.id, ownerVerified: true, fetchApprovalObservedAt: new Date().toISOString(), fetchRequests,
    configuredFetchDomains: domains.map(domain => {
      const [requestedDomain] = cli.normalizeFetchDomains([domain]);
      return {domain, requestedDomain, status: fetchRequests.find(row => row.domain === requestedDomain)?.status ?? "NOT_REPORTED"};
    })};
}
