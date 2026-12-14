import {execFileSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import path from "node:path";

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
// Invoke installed tools directly: packaging must never install into shared dependencies.
for (const [file, ...args] of [
  ["scripts/audit-platform-layout.mjs"],
  ["scripts/web/audit-web-target-boundaries.mjs"],
  ["firebase-functions/scripts/content/youtube-content-compile.js", "--check"],
  ["scripts/web/audit-locales.mjs"],
  ["node_modules/@typescript/native/bin/tsc", "-b"],
  ["node_modules/vite/bin/vite.js", "build", "--mode", "gamesnacks"],
  ["platforms/web/gamesnacks/scripts/prepare-gamesnacks-metadata.mjs"],
  ["platforms/web/gamesnacks/scripts/audit-gamesnacks-artifact.mjs"],
]) {
  execFileSync(process.execPath, [path.join(repository, file), ...args], {
    cwd: repository, stdio: "inherit", env: {...process.env, NODE_ENV: "production", GAMESNACKS_BUILD: "1",
      GAMESNACKS_BUILD_OUT_DIR: path.join(repository, "platforms/web/gamesnacks/build/dist")},
  });
}
