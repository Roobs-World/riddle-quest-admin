import {chmod, cp, lstat, mkdir, mkdtemp, readFile, readdir, symlink, writeFile} from "node:fs/promises";
import {execFileSync} from "node:child_process";
import path from "node:path";
import {sha256, pinnedDevvitVersion} from "./devvit-cli.mjs";
import {verifyStage} from "./verify-stage.mjs";

export function safeArchivePath(name) {
  if (typeof name !== "string" || !name || name.includes("\\") || name.includes("\0") || name.startsWith("/") ||
    name.split("/").some(part => part === "." || part === "..") || /^[A-Za-z]:/u.test(name)) throw new Error("Unsafe archive path");
  return name.replace(/\/$/u, "");
}

/** Extracts only the reviewed runtime handoff, with no links or path traversal. */
export async function extractRuntimeArchive({archivePath, bytes, root, JSZip}) {
  const names = execFileSync("/usr/bin/unzip", ["-Z1", archivePath], {encoding: "utf8"}).trim().split("\n");
  const normalized = names.map(safeArchivePath);
  if (new Set(normalized).size !== normalized.length) throw new Error("Duplicate archive entry");
  const zip = await JSZip.loadAsync(bytes, {checkCRC32: true, createFolders: false});
  for (const entry of Object.values(zip.files)) {
    const name = safeArchivePath(entry.unsafeOriginalName ?? entry.name);
    const type = (Number(entry.unixPermissions ?? 0) & 0o170000);
    if (type && type !== (entry.dir ? 0o040000 : 0o100000)) throw new Error("Non-regular archive entry");
    if (!(name === "build" || name === "build/devvit" || name.startsWith("build/devvit/") ||
      ["devvit.json", "products.json", "README.md", "third-party-licenses.reddit.txt"].includes(name))) throw new Error(`Unexpected runtime archive entry: ${name}`);
    const target = path.join(root, name);
    if (entry.dir) await mkdir(target, {recursive: true, mode: 0o700});
    else {
      await mkdir(path.dirname(target), {recursive: true, mode: 0o700});
      await writeFile(target, await entry.async("nodebuffer"), {flag: "wx", mode: 0o400});
    }
  }
}

export async function inventoryStage(root) {
  const files = [];
  async function walk(relative = "") {
    for (const entry of await readdir(path.join(root, relative), {withFileTypes: true})) {
      if (!relative && ["node_modules", "transport-manifest.json"].includes(entry.name)) continue;
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      const metadata = await lstat(path.join(root, name));
      if (metadata.isSymbolicLink() || (!metadata.isDirectory() && !metadata.isFile())) throw new Error("Unsafe stage entry");
      if (metadata.isDirectory()) await walk(name);
      else {
        const bytes = await readFile(path.join(root, name));
        files.push({path: name, bytes: bytes.length, sha256: sha256(bytes)});
      }
    }
  }
  await walk();
  return files.sort((a, b) => a.path.localeCompare(b.path, "en"));
}

/** Adds a verifier-only package around immutable candidate inputs for the official CLI. */
export async function createTransportStage({directory, archivePath, contents, sourceCommit, archiveSha256, version, packageRoot, cli, sourceExport}) {
  await mkdir(directory, {recursive: true, mode: 0o700});
  const root = await mkdtemp(path.join(directory, "transport-"));
  await extractRuntimeArchive({archivePath, bytes: contents, root, JSZip: cli.JSZip});
  const config = JSON.parse(await readFile(path.join(root, "devvit.json"), "utf8"));
  if (config.name !== "riddle-quest" || config.scripts?.build !== "pnpm build" || !config.dev?.subreddit ||
    config.post?.dir !== "build/devvit/client" || config.server?.dir !== "build/devvit/server" || config.server?.entry !== "index.cjs") throw new Error("Unreviewed Devvit transport configuration");
  await cp(new URL("./verify-stage.mjs", import.meta.url), path.join(root, "verify-stage.mjs"));
  await writeFile(path.join(root, "package.json"), JSON.stringify({name: "riddle-quest-reviewed-transport", private: true, type: "module",
    scripts: {build: "node verify-stage.mjs"}, dependencies: {devvit: pinnedDevvitVersion, "@devvit/client": pinnedDevvitVersion,
      "@devvit/server": pinnedDevvitVersion, "@devvit/web": pinnedDevvitVersion, "@devvit/payments": pinnedDevvitVersion}}, null, 2));
  await writeFile(path.join(root, "pnpm-workspace.yaml"), "packages: []\nverifyDepsBeforeRun: false\n", {flag: "wx", mode: 0o400});
  await symlink(path.join(packageRoot, "node_modules"), path.join(root, "node_modules"), "dir");
  if (sourceExport) await sourceExport(root);
  const files = await inventoryStage(root);
  const assets = await cli.queryAssets(path.join(root, config.post.dir), [], "Client", pinnedDevvitVersion, false);
  const manifest = {schemaVersion: 1, provider: "reddit", sourceCommit, archiveSha256, version, cliVersion: pinnedDevvitVersion,
    toolchain: cli.toolchain, files, client: assets.map(asset => ({path: asset.filePath, bytes: asset.size, sha256: asset.hash})).sort((a, b) => a.path.localeCompare(b.path, "en")),
    serverSha256: sha256(await readFile(path.join(root, config.server.dir, config.server.entry)))};
  await writeFile(path.join(root, "transport-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, {flag: "wx", mode: 0o400});
  for (const file of files) await chmod(path.join(root, file.path), 0o400);
  await verifyStage(root);
  return {root, manifest, config};
}
