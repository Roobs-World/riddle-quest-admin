"use strict";

if (process.versions.node.split(".")[0] !== "22") throw new Error("Platform union audit requires the deployment Node 22 runtime");

const {execFileSync} = require("node:child_process");
const {createHash} = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../../..");
const manifest = require(path.join(root, "docs/common/backend/platform-integration-union.json"));
const git = args => execFileSync("git", args, {cwd: root, encoding: "utf8"}).trim();
const failures = [];
const read = file => fs.readFileSync(path.join(root, file));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const expected = [...manifest.baselineExports, ...manifest.providerSources.flatMap(row => row.addedExports)].sort();
if (manifest.schemaVersion !== 1 || new Set(expected).size !== expected.length || expected.length !== 134) throw new Error("Invalid union export contract");

// Copy provenance is exact; this audit neither calls endpoints nor reads deployment credentials.
for (const source of manifest.providerSources) {
  const files = git(["ls-tree", "-r", "--name-only", source.commit, "--", source.serverRoot]).split("\n").filter(Boolean);
  const currentFiles = [];
  const walk = directory => {for (const item of fs.readdirSync(path.join(root, directory), {withFileTypes: true})) {
    const file = `${directory}/${item.name}`; if (item.isDirectory()) walk(file); else currentFiles.push(file);
  }};
  walk(source.serverRoot);
  for (const file of currentFiles) if (!files.includes(file) && !(source.provider === "web" && file === `${source.serverRoot}/package.json`)) failures.push(`Unreviewed provider source: ${file}`);
  for (const file of files) {
    const original = execFileSync("git", ["show", `${source.commit}:${file}`], {cwd: root});
    if (hash(original) !== hash(read(file))) failures.push(`Reviewed provider source changed: ${file}`);
  }
}
for (const prefix of ["platforms/web/jest/server", "platforms/web/facebook/server", "platforms/web/reddit/server", "platforms/web/yahoo/server", "platforms/native/android/server"]) {
  for (const file of git(["ls-tree", "-r", "--name-only", manifest.baseCommit, "--", prefix]).split("\n").filter(Boolean)) {
    const original = execFileSync("git", ["show", `${manifest.baseCommit}:${file}`], {cwd: root});
    if (hash(original) !== hash(read(file))) failures.push(`Baseline provider implementation changed: ${file}`);
  }
}
const functions = require(path.join(root, "firebase-functions/lib/firebase-functions/src/index.js"));
const actual = Object.entries(functions).filter(([, handler]) => handler.__endpoint).map(([name]) => name).sort();
if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push("Built functions differ from the exact 103 baseline + 31 additive export inventory");
for (const name of manifest.legacyDeployedNamesToPreserve) {
  if (actual.includes(name)) failures.push(`Legacy deployed endpoint was silently reintroduced: ${name}`);
}
const deleteSecrets = functions.deleteAccount.__endpoint.secretEnvironmentVariables.map(item => item.key).sort();
if (JSON.stringify(deleteSecrets) !== JSON.stringify([...manifest.sharedDeleteAccountRequiredSecrets].sort())) failures.push("Shared deletion secret coupling changed without review");
if (failures.length) throw new Error(failures.join("\n"));
const endpoints = expected.map(name => {
  const endpoint = functions[name].__endpoint;
  return {name, regions: endpoint.region ?? [], runtime: "nodejs22", minInstances: endpoint.minInstances,
    secrets: (endpoint.secretEnvironmentVariables ?? []).map(item => item.key).sort(),
    trigger: endpoint.scheduleTrigger ? "schedule" : endpoint.httpsTrigger ? "https" : endpoint.callableTrigger ? "callable" : "event"};
});
if (process.argv.includes("--json")) console.log(JSON.stringify({schemaVersion: 1, baseCommit: manifest.baseCommit,
  baselineCount: manifest.baselineExports.length, addedCount: expected.length - manifest.baselineExports.length,
  totalCount: expected.length, endpoints, legacyDeployedNamesToPreserve: manifest.legacyDeployedNamesToPreserve}, null, 2));
else console.log(`Platform integration union audit passed: ${manifest.baselineExports.length} unchanged baseline provider exports + ${expected.length - manifest.baselineExports.length} additions; exact reviewed provider files; shared deletion secrets retained.`);
