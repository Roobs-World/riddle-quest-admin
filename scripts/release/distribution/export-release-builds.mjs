import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const dist = path.join(root, "dist");
const records = path.join(root, "docs/common/releases");
const registry = JSON.parse(await readFile(path.join(records, "deployment-branches.json"), "utf8")).targets;
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const json = file => readFile(file, "utf8").then(JSON.parse);
const git = args => execFileSync("git", args, {cwd: root, encoding: "utf8"}).trim();
const exists = async file => { try { return await lstat(file); } catch (error) { if (error.code === "ENOENT") return null; throw error; } };
const worktrees = git(["worktree", "list", "--porcelain"]).split("\n\n").map(block => ({
  directory: /^worktree (.+)$/mu.exec(block)?.[1], branch: /^branch refs\/heads\/(.+)$/mu.exec(block)?.[1],
})).filter(row => row.directory);
for (let index = 2; index < process.argv.length; index++) {
  const flag = process.argv[index];
  if (flag === "--check") continue;
  if (!["--target", "--source"].includes(flag) || !process.argv[index + 1] || process.argv[index + 1].startsWith("--")) throw new Error("Usage: export-release-builds.mjs [--check] [--target name] [--source registered-worktree]");
  index++;
}
const requested = process.argv.includes("--target") ? process.argv[process.argv.indexOf("--target") + 1] : null;
const sourceOverride = process.argv.includes("--source") ? process.argv[process.argv.indexOf("--source") + 1] : null;
if (requested && !registry.some(row => row.target === requested)) throw new Error("Unknown export target");
if (sourceOverride && (!requested || !worktrees.some(row => row.directory === path.resolve(sourceOverride)))) throw new Error("--source requires --target and a registered Git worktree");
let prior;
const readPrior = async () => await exists(path.join(dist, "index.json")) ? await json(path.join(dist, "index.json")) : {schemaVersion: 1, targets: []};
async function atomicWrite(file, bytes) {
  const temporary = `${file}.tmp-${process.pid}`;
  await writeFile(temporary, bytes, {flag: "wx"});
  await rename(temporary, file);
}
const safe = value => {
  if (typeof value !== "string" || !value || value.includes("\\") || value.includes(":")) throw new Error("Unsafe export path");
  const parts = value.split("/");
  if (parts.some(part => !part || part.startsWith(".") || ["node_modules", "private", "credentials"].includes(part.toLowerCase())) ||
    /config\.private|admin-sdk|service.account|\.(?:pem|key|jks|keystore)$/iu.test(value)) throw new Error("Sensitive/unsafe export path");
  return value;
};
async function regular(file) {
  const information = await lstat(file);
  if (!information.isFile() || information.isSymbolicLink()) throw new Error("Export source must be a regular file");
  return readFile(file);
}
async function verifyExport(record) {
  const folder = path.join(root, safe(record.path));
  const manifest = await json(path.join(folder, "export.json"));
  if (hash(await regular(path.join(folder, "export.json"))) !== record.manifestSha256) throw new Error(`Changed export manifest: ${record.path}`);
  for (const file of manifest.files) {
    const bytes = await regular(path.join(folder, safe(file.file)));
    if (bytes.length !== file.bytes || hash(bytes) !== file.sha256) throw new Error(`Changed exported bytes: ${record.path}/${file.file}`);
  }
  const actual = [];
  async function walk(directory, prefix = "") {
    for (const entry of await readdir(directory, {withFileTypes: true})) {
      const file = prefix + entry.name;
      if (entry.isSymbolicLink()) throw new Error("Symlink in export");
      if (entry.isDirectory()) await walk(path.join(directory, entry.name), `${file}/`);
      else if (file !== "export.json") actual.push(file);
    }
  }
  await walk(folder);
  if (JSON.stringify(actual.sort()) !== JSON.stringify(manifest.files.map(row => row.file).sort())) throw new Error(`Unexpected export files: ${record.path}`);
  return manifest;
}
if (process.argv.includes("--check")) {
  if (await exists(path.join(dist, ".export-lock"))) throw new Error("An export mutation is in progress");
  prior = await readPrior();
  if (JSON.stringify(prior.targets.map(row => row.target).sort()) !== JSON.stringify(registry.map(row => row.target).sort())) throw new Error("Distribution inventory must retain every unique destination");
  if (await readFile(path.join(dist, "index.json"), "utf8") !== await readFile(path.join(records, "distribution-artifacts.json"), "utf8")) throw new Error("Tracked distribution inventory differs from dist index");
  let checked = 0;
  for (const target of prior.targets) {
    const pointer = await json(path.join(dist, target.target, "latest.json"));
    const latest = target.exports.find(row => row.path === target.latest) ?? null;
    if (pointer.target !== target.target || pointer.status !== target.status || JSON.stringify(pointer.latest) !== JSON.stringify(latest)) throw new Error(`Latest pointer differs: ${target.target}`);
    for (const entry of target.exports) {
      if (!entry.path.startsWith(`dist/${target.target}/`)) throw new Error("Distribution artifact assigned to wrong target");
      await verifyExport(entry); checked++;
    }
  }
  console.log(`Distribution hash check passed: ${prior.targets.length} targets, ${checked} immutable exports.`);
  process.exit(0);
}
await mkdir(dist, {recursive: true});
const lock = path.join(dist, ".export-lock");
await mkdir(lock);
let staging;
try {
  // Read the mutable snapshot only after acquiring exclusive ownership.
  prior = await readPrior();
  const supplemental = await exists(path.join(records, "distribution-sources.json")) ? await json(path.join(records, "distribution-sources.json")) : {sources: []};
  const results = [];
  for (const target of registry) {
    const previous = prior.targets.find(row => row.target === target.target);
    if (requested && target.target !== requested) {
      const retained = previous ?? {target: target.target, status: "unavailable", note: "No verified artifact exported.", exports: [], latest: null};
      results.push(retained);
      await mkdir(path.join(dist, target.target), {recursive: true});
      await atomicWrite(path.join(dist, target.target, "latest.json"), `${JSON.stringify({schemaVersion: 1, target: target.target, status: retained.status, latest: retained.exports.find(row => row.path === retained.latest) ?? null}, null, 2)}\n`);
      continue;
    }
    const directories = [...new Set([
      ...(sourceOverride ? [path.resolve(sourceOverride)] : worktrees.filter(row => row.branch === target.branch).map(row => row.directory)),
      path.resolve(root, `../riddle-quest-${target.target}`), path.resolve(root, "../riddle-quest"),
    ])];
    const candidates = [];
    for (const directory of directories) {
      const build = path.join(directory, `platforms/web/${target.target}/build`);
      if (!await exists(build)) continue;
      for (const entry of await readdir(build)) {
        if (/\.zip\.manifest\.json$/u.test(entry)) candidates.push({worktree: directory, receipt: path.relative(directory, path.join(build, entry)), kind: "zip"});
      }
    }
    candidates.push(...supplemental.sources.filter(row => row.target === target.target).map(row => ({...row, worktree: path.resolve(root, row.worktree)})));
    const exported = [...(previous?.exports ?? [])];
    const rejected = [];
    for (const candidate of candidates) {
      try {
        const receiptPath = path.join(candidate.worktree, candidate.receipt);
        const receiptBytes = await regular(receiptPath);
        const receipt = JSON.parse(receiptBytes);
        if ((receipt.platform ?? receipt.target ?? receipt.provider ?? target.target) !== target.target) throw new Error("Receipt belongs to a different target");
        const sourceCommit = candidate.sourceCommit ?? receipt.sourceCommit ?? receipt.sourceRevision ?? receipt.runtimeSourceCommit ?? receipt.source?.commit;
        if (!/^[0-9a-f]{40}$/u.test(sourceCommit ?? "")) throw new Error("Receipt has no exact source commit");
        git(["cat-file", "-e", `${sourceCommit}^{commit}`]);
        const sourceCommitTime = Number(git(["show", "-s", "--format=%ct", sourceCommit]));
        if (candidate.receiptSha256 && hash(receiptBytes) !== candidate.receiptSha256) throw new Error("Source evidence receipt changed");
        const classification = candidate.classification ?? (receipt.sourceArtifact ? "historical-neutral-review" : receipt.purpose ?? "native-candidate");
        const archiveHash = candidate.sha256 ?? receipt.sha256 ?? receipt.archive?.sha256;
        const sourceFiles = receipt.files ?? [];
        let identity;
        if (candidate.kind === "runtime") {
          if (!sourceFiles.length) throw new Error("Runtime receipt has no file inventory");
          identity = hash(Buffer.from(JSON.stringify(sourceFiles.map(({file, sha256}) => ({file, sha256})).sort((a, b) => a.file.localeCompare(b.file)))));
        } else {
          if (!/^[0-9a-f]{64}$/u.test(archiveHash ?? "")) throw new Error("Receipt has no archive hash");
          identity = archiveHash;
        }
        const destination = `dist/${target.target}/${sourceCommit}/${identity}`;
        const already = exported.find(row => row.path === destination);
        if (already) { await verifyExport(already); continue; }
        staging = await mkdtemp(path.join(dist, ".staging-"));
        const files = [];
        let runtimeBytes = 0;
        let runtimeFileCount = 0;
        let archiveBytes = null;
        const add = async (name, bytes) => {
          safe(name);
          if (bytes.includes(Buffer.from("-----BEGIN PRIVATE KEY-----")) || bytes.includes(Buffer.from('"private_key":'))) throw new Error("Private credentials in export source");
          const file = path.join(staging, name);
          await mkdir(path.dirname(file), {recursive: true});
          await writeFile(file, bytes, {flag: "wx"});
          files.push({file: name, bytes: bytes.length, sha256: hash(bytes)});
        };
        if (candidate.kind === "runtime") {
          const runtime = path.join(candidate.runtimeWorktree ? path.resolve(root, candidate.runtimeWorktree) : candidate.worktree, candidate.runtime);
          for (const row of sourceFiles) {
            const bytes = await regular(path.join(runtime, safe(row.file)));
            if (hash(bytes) !== row.sha256) throw new Error(`Runtime changed: ${row.file}`);
            await add(`runtime/${row.file}`, bytes); runtimeBytes += bytes.length; runtimeFileCount++;
          }
        } else {
          const archive = candidate.archive ? path.join(candidate.worktree, candidate.archive)
            : path.join(path.dirname(receiptPath), safe(receipt.artifact));
          const bytes = await regular(archive);
          if (hash(bytes) !== archiveHash) throw new Error("Archive differs from receipt hash");
          archiveBytes = bytes.length;
          await add(`packages/${path.basename(archive)}`, bytes);
          if (candidate.kind === "binary") { runtimeBytes = null; runtimeFileCount = null; }
          if (candidate.kind !== "binary") {
            const layout = candidate.layout ?? "runtime";
            const inventory = JSON.parse(execFileSync("python3", [path.join(root, "scripts/release/distribution/archive_inventory.py"), archive, path.join(staging, layout)], {encoding: "utf8", maxBuffer: 16 * 1024 * 1024}));
            if (sourceFiles.length && (sourceFiles.length !== inventory.files.length || sourceFiles.some(row => !inventory.files.some(actual => actual.file === row.file && actual.sha256 === row.sha256)))) throw new Error("Archive inventory differs from receipt");
            for (const row of inventory.files) files.push({...row, file: `${layout}/${row.file}`});
            runtimeBytes = inventory.bytes; runtimeFileCount = inventory.files.length;
          }
        }
        if (hash(await regular(receiptPath)) !== hash(receiptBytes)) throw new Error("Receipt changed during export");
        const exportedAt = new Date().toISOString();
        const manifest = {schemaVersion: 1, target: target.target, sourceCommit, sourceCommitTime, artifactIdentity: identity, classification,
          exportedAt, sourceReceipt: candidate.receipt, sourceReceiptSha256: hash(receiptBytes),
          sourceWorktree: path.basename(candidate.worktree), verification: "Exact receipt/source and copied-byte hashes; no new build or hosted acceptance",
          releaseBoundary: receipt.releaseBoundary ?? candidate.note ?? "Export is not evidence of publication or provider acceptance.",
          archiveBytes, runtimeBytes, runtimeFileCount, files: files.sort((a, b) => a.file.localeCompare(b.file))};
        const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
        await writeFile(path.join(staging, "export.json"), manifestBytes);
        await mkdir(path.dirname(path.join(root, destination)), {recursive: true});
        let record = {path: destination, sourceCommit, sourceCommitTime, artifactIdentity: identity, classification, exportedAt,
          archiveBytes, runtimeBytes, runtimeFileCount, manifestSha256: hash(manifestBytes)};
        if (await exists(path.join(root, destination))) {
          const retainedBytes = await regular(path.join(root, destination, "export.json"));
          const retained = JSON.parse(retainedBytes);
          if (retained.target !== target.target || retained.sourceCommit !== sourceCommit || retained.artifactIdentity !== identity ||
            retained.sourceReceiptSha256 !== manifest.sourceReceiptSha256 || retained.classification !== classification ||
            JSON.stringify(retained.files) !== JSON.stringify(manifest.files)) throw new Error("Unindexed export conflicts with exact source/receipt bytes");
          record = {...record, exportedAt: retained.exportedAt, manifestSha256: hash(retainedBytes)};
          await verifyExport(record);
          await rm(staging, {recursive: true, force: true}); staging = undefined;
        } else { await rename(staging, path.join(root, destination)); staging = undefined; }
        await verifyExport(record); exported.push(record);
      } catch (error) {
        rejected.push({receipt: `${path.basename(candidate.worktree)}/${candidate.receipt}`, reason: String(error.message)});
        if (staging) { await rm(staging, {recursive: true, force: true}); staging = undefined; }
      }
    }
    const ranked = [...exported].sort((a, b) => Number(a.classification.startsWith("historical-")) - Number(b.classification.startsWith("historical-")) || b.sourceCommitTime - a.sourceCommitTime || b.exportedAt.localeCompare(a.exportedAt));
    const latest = ranked[0] ?? null;
    const status = latest ? latest.classification.startsWith("historical-") ? "review-only" : "exported" : rejected.length ? "blocked" : "unavailable";
    const note = latest ? status === "review-only" ? "Existing historical artifact only; no current native release claimed." : "Hash-verified artifact copied; provider acceptance is separate."
      : supplemental.unavailableNotes?.[target.target] ?? (rejected.length ? "Existing artifacts could not satisfy source/hash/safety checks." : "No exact source-bound artifact receipt discovered; nothing synthesized.");
    const record = {target: target.target, status, note, exports: exported, latest: latest?.path ?? null, rejected};
    results.push(record);
    await mkdir(path.join(dist, target.target), {recursive: true});
    await atomicWrite(path.join(dist, target.target, "latest.json"), `${JSON.stringify({schemaVersion: 1, target: target.target, status, latest}, null, 2)}\n`);
  }
  const index = {schemaVersion: 1, targets: results};
  const bytes = `${JSON.stringify(index, null, 2)}\n`;
  await atomicWrite(path.join(dist, "index.json"), bytes);
  await atomicWrite(path.join(records, "distribution-artifacts.json"), bytes);
  console.log(`Export inventory: ${results.length} targets; ${results.filter(row => row.status === "exported").length} source-bound targets; ${results.filter(row => row.status === "review-only").length} historical review only; ${results.filter(row => ["blocked", "unavailable"].includes(row.status)).length} unavailable/blocked.`);
} finally {
  if (staging) await rm(staging, {recursive: true, force: true});
  await rm(lock, {recursive: true});
}
