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

/** Binds each exact-version asset ID to the provider's stored candidate content signature. */
export async function verifyRemoteAssetSignatures({cli, bundle, manifest}) {
  const {statuses} = await cli.clients.createAppClient().CheckIfMediaExists({slug: "riddle-quest",
    signatures: manifest.client.map(file => ({filePath: file.path, size: file.bytes, hash: file.sha256, isWebviewAsset: true}))});
  if (!Array.isArray(statuses) || statuses.length !== manifest.client.length || new Set(statuses.map(row => row.filePath)).size !== statuses.length) throw new Error("Provider asset signature inventory differs");
  for (const file of manifest.client) {
    const status = statuses.find(row => row.filePath === file.path);
    if (!status || status.isNew !== false || !status.existingMediaId || status.existingMediaId !== bundle.webviewAssets[file.path]) throw new Error(`Exact-version asset does not match candidate signature: ${file.path}`);
  }
  return {providerAssetSignaturesVerified: statuses.length, providerAssetMapSha256: sha256(JSON.stringify(Object.entries(bundle.webviewAssets).sort(([a], [b]) => a.localeCompare(b, "en"))))};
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
    const [identity, result] = await Promise.all([cli.user.fetchUserDisplayName(token), cli.clients.createAppClient().GetBySlug({slug: "riddle-quest"})]);
    if (!identity.ok || !identity.value || result.app?.owner?.displayName !== identity.value) throw new Error("Absence resolution account does not own the Reddit app");
    if (!appId || result.app?.id !== appId || !Array.isArray(result.versions)) throw new Error("Provider app version inventory does not match the retained attempt");
    const versions = result.versions.map(row => {
      const parts = [row.majorVersion, row.minorVersion, row.patchVersion, ...(row.prereleaseVersion === undefined ? [] : [row.prereleaseVersion])];
      if (!parts.every(part => Number.isSafeInteger(part) && part >= 0)) throw new Error("Invalid provider version inventory");
      return parts.join(".");
    }).sort();
    if (versions.includes(version)) throw new Error("Provider app inventory still contains the attempted version");
    return {appId, version, ownerVerified: true, checkedAt: new Date().toISOString(), exactLookup: "not_found", appList: "absent",
      listedVersions: versions.length, versionListSha256: sha256(JSON.stringify(versions))};
  }
  throw new Error("Exact provider version exists or absence was not proven");
}
