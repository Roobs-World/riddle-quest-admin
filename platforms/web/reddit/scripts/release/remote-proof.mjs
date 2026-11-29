import {sha256} from "./devvit-cli.mjs";

export function validateAssetOrigin(value, appName = "riddle-quest") {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
    url.pathname !== "/" || !url.hostname.startsWith(`${appName}-`) || !url.hostname.endsWith("-webview.devvit.net")) throw new Error("Supply the observed exact-version Reddit webview origin without a path or signed query");
  return url.origin;
}

/** Checks provider-returned server code and asset inventory before any browser acceptance claim. */
export function verifyRemoteBundle({bundle, manifest}) {
  if (bundle?.actor?.version !== manifest.version || typeof bundle.server?.code !== "string" ||
    sha256(Buffer.from(bundle.server.code)) !== manifest.serverSha256) throw new Error("Remote Reddit server does not match the reviewed candidate");
  const actual = Object.keys(bundle.webviewAssets ?? {}).sort();
  const expected = manifest.client.map(file => file.path).sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error("Remote Reddit client inventory does not match the reviewed candidate");
  if (!actual.every(file => typeof bundle.webviewAssets[file] === "string" && bundle.webviewAssets[file].endsWith(`/${file}`))) throw new Error("Invalid provider client asset mapping");
  return {serverSha256: manifest.serverSha256, clientFiles: expected.length};
}

/** Supplemental evidence that candidate content exists in this app's media registry. */
export async function verifyRemoteAssetSignatures({cli, manifest}) {
  const {statuses} = await cli.clients.createAppClient().CheckIfMediaExists({slug: "riddle-quest",
    signatures: manifest.client.map(file => ({filePath: file.path, size: file.bytes, hash: file.sha256, isWebviewAsset: true}))});
  if (!Array.isArray(statuses) || statuses.length !== manifest.client.length || new Set(statuses.map(row => row.filePath)).size !== statuses.length) throw new Error("Provider asset signature inventory differs");
  for (const file of manifest.client) {
    const status = statuses.find(row => row.filePath === file.path);
    if (!status || status.isNew !== false || typeof status.existingMediaId !== "string" || !status.existingMediaId) throw new Error(`Candidate content is absent from app registry: ${file.path}`);
  }
  return {appContentSignaturesVerified: statuses.length, mediaRegistryEvidence: "supplemental-app-content-existence"};
}

const numericVersion = value => typeof value === "string" && /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2,3}$/u.test(value);
const postLocation = value => {
  const url = new URL(value);
  const match = /^\/r\/([A-Za-z0-9_]+)\/comments\/([a-z0-9]+)(?:\/[^/?#]*)?\/?$/u.exec(url.pathname);
  if (url.protocol !== "https:" || !["reddit.com", "www.reddit.com"].includes(url.hostname) || url.username || url.password || url.port || url.search || url.hash || !match) throw new Error("Observation must identify a canonical Reddit post");
  return {subreddit: match[1], postId: `t3_${match[2]}`};
};

/** Validates observed hostname continuity; this is browser provenance, not an SDK origin contract. */
export function validateHostObservation(observation, {manifest, assetOrigin}) {
  if (observation?.schemaVersion !== 1 || observation.provider !== "reddit" || observation.method !== "canonical-reddit-post-iframe" ||
    observation.appSlug !== "riddle-quest" || observation.version !== manifest.version || !numericVersion(observation.version) ||
    typeof observation.observedAt !== "string" || !Number.isFinite(Date.parse(observation.observedAt)) ||
    new Date(observation.observedAt).toISOString() !== observation.observedAt) throw new Error("Invalid exact-version browser observation");
  const location = postLocation(observation.postUrl);
  const prior = observation.previous;
  if (!prior || !numericVersion(prior.version) || prior.version === observation.version ||
    JSON.stringify(postLocation(prior.postUrl)) !== JSON.stringify(location)) throw new Error("Observation must retain the same canonical post before the exact install");
  const frame = (value, version) => {
    const url = new URL(value);
    const match = new RegExp(`^riddle-quest-([a-z0-9]{1,32})-${version.replaceAll(".", "-")}-webview\\.devvit\\.net$`, "u").exec(url.hostname);
    if (!match || url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
      !manifest.client.some(file => `/${file.path}` === url.pathname) || !["/splash.html", "/game.html"].includes(url.pathname)) throw new Error("Observed iframe does not identify the exact app version and entrypoint");
    return {origin: url.origin, instance: match[1]};
  };
  const currentFrame = frame(observation.iframeUrl, observation.version);
  const previousFrame = frame(prior.iframeUrl, prior.version);
  if (currentFrame.instance !== previousFrame.instance || (assetOrigin && assetOrigin !== currentFrame.origin)) throw new Error("Observed origin does not match the retained same-app post provenance");
  return {assetOrigin: currentFrame.origin, ...location, observation: {schemaVersion: 1, provider: "reddit", method: observation.method,
    appSlug: observation.appSlug, version: observation.version, observedAt: observation.observedAt, postUrl: observation.postUrl,
    iframeUrl: observation.iframeUrl, previous: {version: prior.version, postUrl: prior.postUrl, iframeUrl: prior.iframeUrl}}};
}

/** Confirms that the observed post's subreddit currently runs the exact provider version. */
export async function verifyObservedInstallation({cli, binding, appId, appVersion}) {
  const result = await cli.clients.createInstallationsClient().GetByAppNameAndInstallLocation({slug: "riddle-quest", type: 1, location: `r/${binding.subreddit}`});
  if (result.app?.id !== appId || result.appVersion?.id !== appVersion.id || result.installation?.type !== 1 ||
    result.installation.appInstallState !== 0 || result.installation.location?.name?.toLowerCase() !== binding.subreddit.toLowerCase()) throw new Error("Observed post does not have the exact active provider installation");
  return {installationId: result.installation.id, remoteVersionId: appVersion.id, installationVerifiedAt: new Date().toISOString()};
}

/** Compares actual CDN bytes, including the pinned CLI's normal HTML injection. */
export async function verifyRemoteAssets({manifest, assetOrigin, fetcher = fetch}) {
  const origin = validateAssetOrigin(assetOrigin);
  const remaining = [...manifest.client];
  const verified = [];
  async function worker() {
    while (remaining.length) {
      const file = remaining.shift();
      const url = new URL(file.path, `${origin}/`);
      if (url.origin !== origin) throw new Error("Unsafe remote asset path");
      const response = await fetcher(url, {redirect: "error", signal: AbortSignal.timeout(20_000)});
      if (response.status !== 200) throw new Error(`Remote asset unavailable: ${file.path} (${response.status})`);
      const chunks = [];
      let bytes = 0;
      for await (const chunk of response.body) {
        bytes += chunk.length;
        if (bytes > file.bytes) throw new Error(`Remote asset size differs: ${file.path}`);
        chunks.push(chunk);
      }
      if (bytes !== file.bytes || sha256(Buffer.concat(chunks)) !== file.sha256) throw new Error(`Remote asset bytes differ: ${file.path}`);
      verified.push(file.path);
    }
  }
  await Promise.all(Array.from({length: Math.min(6, remaining.length)}, worker));
  return {assetOrigin: origin, clientFiles: verified.length, clientManifestSha256: sha256(JSON.stringify(manifest.client))};
}

export async function readExactRemoteBundle(cli, version) {
  const client = cli.clients.createAppVersionClient();
  const info = await client.GetBySlugAndVersionNumber({slug: "riddle-quest", version});
  const appVersion = info.appVersion;
  if (!appVersion?.id) throw new Error("Provider did not return the exact Reddit version");
  if (appVersion.buildStatus !== 1) throw new Error("Exact Reddit version has not reached READY");
  const response = await client.GetAppVersionBundle({id: appVersion.id});
  if (response.actorBundles.length !== 1 || response.actorBundles[0].actor !== "main") throw new Error("Unexpected remote Reddit actor inventory");
  return {appVersion, bundle: response.actorBundles[0].bundle};
}

/** A network error or empty response is never sufficient to settle an uncertain attempt. */
export async function proveRemoteVersionAbsent({cli, version, appId}) {
  try {
    await cli.clients.createAppVersionClient().GetBySlugAndVersionNumber({slug: "riddle-quest", version});
  } catch (error) {
    if (error.code !== "not_found" || error.message !== `Unable to find version "${version}" of "riddle-quest"`) throw new Error("Exact provider lookup did not authoritatively confirm absence", {cause: error});
    const token = await cli.auth.getAccessToken();
    if (!token) throw new Error("Absence resolution requires the authenticated app owner");
    const identity = await cli.user.fetchUserDisplayName(token);
    if (!identity.ok || !identity.value) throw new Error("Absence resolution account does not own the Reddit app");
    const client = cli.clients.createAppClient();
    const seen = new Set();
    const pageSize = 100;
    let offset = 0;
    let pages = 0;
    while (pages < 100) {
      const result = await client.GetBySlug({slug: "riddle-quest", limit: pageSize, offset, hidePrereleaseVersions: false});
      pages++;
      if (result.app?.owner?.displayName !== identity.value) throw new Error("Absence resolution account does not own the Reddit app");
      if (!appId || result.app?.id !== appId || !Array.isArray(result.versions) || result.versions.length > pageSize) throw new Error("Provider app version inventory does not match the retained attempt");
      if (result.versions.length === 0) {
        const versions = [...seen].sort();
        return {appId, version, ownerVerified: true, checkedAt: new Date().toISOString(), exactLookup: "not_found", appList: "absent",
          pages, listedVersions: versions.length, versionListSha256: sha256(JSON.stringify(versions))};
      }
      for (const row of result.versions) {
        const parts = [row.majorVersion, row.minorVersion, row.patchVersion, ...(row.prereleaseVersion === undefined ? [] : [row.prereleaseVersion])];
        if (!parts.every(part => Number.isSafeInteger(part) && part >= 0)) throw new Error("Invalid provider version inventory");
        const listed = parts.join(".");
        if (listed === version) throw new Error("Provider app inventory still contains the attempted version");
        if (seen.has(listed)) throw new Error("Provider version pagination repeated an entry; absence is unproven");
        seen.add(listed);
      }
      offset += result.versions.length;
    }
    throw new Error("Provider version pagination did not finish; absence is unproven");
  }
  throw new Error("Exact provider version exists or absence was not proven");
}
