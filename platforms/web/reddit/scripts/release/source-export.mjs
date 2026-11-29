import {execFileSync} from "node:child_process";
import {mkdir, writeFile} from "node:fs/promises";
import path from "node:path";

const roots = ["src/", "public/", "scripts/", "config/", "licenses/", "platforms/web/"];
const rootFiles = new Set(["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".npmrc", ".nvmrc", "tsconfig.json", "tsconfig.shared.json", "vite.config.ts", "index.html"]);

/** Selects tracked review source only; backend, credentials and generated/private output never enter it. */
export function allowedReviewSource(file) {
  if (file.split("/").some(part => part.startsWith(".env") || ["node_modules", "build", "dist", ".git", "evidence"].includes(part))) return false;
  if (/^platforms\/web\/[^/]+\/server\//u.test(file) || /(?:credentials?|secrets?|private-key|service-account).*\.(?:json|env|pem|key)$/iu.test(path.basename(file))) return false;
  return rootFiles.has(file) || roots.some(root => file.startsWith(root)) || /^platforms\/web\/[a-z0-9-]+\/release\.json$/u.test(file) || file === "docs/reddit/README.md";
}

/** Exports immutable Git blobs, not the working tree or ignored files, for normal provider source review. */
export async function exportReviewedSource({repository, commit, destination}) {
  if (!/^[0-9a-f]{40}$/u.test(commit)) throw new Error("Invalid reviewed source commit");
  const entries = execFileSync("git", ["ls-tree", "-rz", "--full-tree", commit], {cwd: repository, encoding: "utf8"}).split("\0").filter(Boolean);
  let count = 0;
  for (const entry of entries) {
    const [header, file] = entry.split("\t");
    if (!allowedReviewSource(file)) continue;
    const [mode, kind, object] = header.split(" ");
    if (kind !== "blob" || !["100644", "100755"].includes(mode)) throw new Error(`Non-regular review source: ${file}`);
    const content = execFileSync("git", ["cat-file", "blob", object], {cwd: repository, maxBuffer: 128 * 1024 * 1024});
    if (/-----BEGIN(?: [A-Z0-9]+)* PRIVATE KEY-----\r?\n[A-Za-z0-9+/=\r\n]{32,}/u.test(content.toString("utf8"))) throw new Error(`Private key in selected review source: ${file}`);
    const target = path.join(destination, "reviewed-source", file);
    await mkdir(path.dirname(target), {recursive: true, mode: 0o700});
    await writeFile(target, content, {flag: "wx", mode: 0o400});
    count++;
  }
  if (count === 0) throw new Error("Review source export is empty");
  await writeFile(path.join(destination, "SOURCE-REVIEW.md"), `# Reviewed Reddit source\n\nSource revision: ${commit}.\n\nThe reviewed-source directory contains the tracked shared game, web clients, Reddit Devvit server, browser build tooling, license notices, configuration and dependency lockfile from this revision. Firebase provider-server modules, native app code, credentials, private receipts and ignored build output are excluded. This application review export is not a standalone copy of the entire monorepo; repository-wide layout checks require the original checkout.\n\nThe transport package's build script verifies the supplied runtime manifest; it does not compile source. Reproduce the candidate in a checkout of this revision with the pinned Node/pnpm versions, pnpm install --frozen-lockfile, and pnpm build:reddit. The complete build receipt binds those runtime files to this revision. Provider HTML injection is separately hashed using the pinned official CLI.\n`, {flag: "wx", mode: 0o400});
  return count;
}
