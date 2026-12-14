import {readFile, readdir, lstat} from "node:fs/promises";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import path from "node:path";

const hash = bytes => createHash("sha256").update(bytes).digest("hex");

/** Verifies the transport stage; this replaces compilation in its package build script. */
export async function verifyStage(root) {
  const manifest = JSON.parse(await readFile(path.join(root, "transport-manifest.json"), "utf8"));
  const expected = new Map(manifest.files.map(file => [file.path, file]));
  if (expected.size !== manifest.files.length) throw new Error("Duplicate transport manifest path");
  const found = [];
  async function walk(directory, relative = "") {
    for (const entry of await readdir(directory, {withFileTypes: true})) {
      const file = relative ? `${relative}/${entry.name}` : entry.name;
      if (!relative && ["node_modules", "transport-manifest.json"].includes(entry.name)) continue;
      const metadata = await lstat(path.join(root, file));
      if (metadata.isSymbolicLink() || (!metadata.isDirectory() && !metadata.isFile()) || (metadata.isFile() && metadata.nlink !== 1)) throw new Error(`Unsafe stage entry: ${file}`);
      if (metadata.isDirectory()) await walk(path.join(root, file), file);
      else {
        const record = expected.get(file);
        const bytes = await readFile(path.join(root, file));
        if (!record || bytes.length !== record.bytes || hash(bytes) !== record.sha256) throw new Error(`Transport file changed: ${file}`);
        found.push(file);
      }
    }
  }
  await walk(root);
  if (found.length !== expected.size) throw new Error("Transport manifest file is missing");
  return manifest;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await verifyStage(path.dirname(fileURLToPath(import.meta.url)));
  console.log("Reviewed Reddit transport files verified; no application build performed.");
}
