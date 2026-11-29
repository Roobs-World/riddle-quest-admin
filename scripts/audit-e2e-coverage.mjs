import {readdir, readFile} from "node:fs/promises";
import path from "node:path";
import {webApplications, platformServerRoots} from "./platform-layout.mjs";

const root = process.cwd();
if (process.argv.length > 2) throw new Error("E2E coverage audit accepts no options.");

/** Collects files below a directory that satisfy a predicate. */
async function collect(directory, predicate) {
  const entries = await readdir(directory, {withFileTypes: true});
  const files = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(absolute, predicate)));
    else if (predicate(entry.name)) files.push(absolute);
  }
  return files;
}

const rootPackage = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
const projectScripts = Object.values(rootPackage.scripts ?? {}).join("\n");
const serverPackage = JSON.parse(await readFile(path.join(root, "firebase-functions/package.json"), "utf8"));
const emulatorConfigurations = new Set(["config/testing/jest.rules.config.js"]);
for (const script of Object.values(serverPackage.scripts ?? {})) {
  if (!script.includes("emulators:exec")) continue;
  for (const match of script.matchAll(/--config\s+((?:config\/testing\/)?jest[\w.-]+\.config\.js)/gu)) emulatorConfigurations.add(match[1]);
}
const emulatorConfig = (await Promise.all([...emulatorConfigurations]
  .map(name => readFile(path.join(root, "firebase-functions", name), "utf8")))).join("\n");

const browserRoots = ["src", ...webApplications
  .map(target => `platforms/web/${target}/src`)];
const browserSuites = (await Promise.all(browserRoots.map(directory => collect(path.join(root, directory),
  name => name.endsWith(".jest-playwright.test.ts"))))).flat();
const integrationSuites = (await Promise.all(["firebase-functions/src", ...platformServerRoots]
  .map(directory => collect(path.join(root, directory), name => name.endsWith(".it.test.ts"))))).flat();

const missingBrowserSuites = browserSuites.filter((file) => !projectScripts.includes(path.basename(file)));
const missingIntegrationSuites = integrationSuites.filter((file) => !emulatorConfig.includes(path.basename(file)));
const failures = [];

if (missingBrowserSuites.length > 0) {
  failures.push(
    `Playwright suites missing from root scripts: ${missingBrowserSuites.map((file) => path.relative(root, file)).join(", ")}`,
  );
}
if (missingIntegrationSuites.length > 0) {
  failures.push(
    `Emulator integration suites missing from registered configurations: ${missingIntegrationSuites.map((file) => path.relative(root, file)).join(", ")}`,
  );
}
if (failures.length > 0) {
  console.error("E2E coverage audit failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log(
    `E2E coverage audit passed (full): ${browserSuites.length} Playwright suites and ${integrationSuites.length} emulator suites have canonical entry points.`,
  );
}
