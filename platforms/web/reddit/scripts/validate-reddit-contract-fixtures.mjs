#!/usr/bin/env node
import {readdir, readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {FIXTURE_TYPES, validateRedditContractFixture} from "./reddit-contract-fixture.mjs";
import {requiredDeploymentContracts} from "./release/deployment-contracts.mjs";

export async function validateRedditContractFixtureDirectory(directory, {requiredTypes = [...FIXTURE_TYPES]} = {}) {
  if (!Array.isArray(requiredTypes) || !requiredTypes.length || requiredTypes.some(type => !FIXTURE_TYPES.has(type))) throw new Error("invalid-reddit-required-contract-types");
  let entries;
  try { entries = (await readdir(directory, {withFileTypes: true})).filter((entry) => entry.isFile() && entry.name.endsWith(".json")); }
  catch { throw new Error("reddit-contract-fixtures-missing"); }
  const seenTypes = new Set();
  const seenSources = new Set();
  for (const entry of entries) {
    let fixture;
    try { fixture = JSON.parse(await readFile(path.join(directory, entry.name), "utf8")); }
    catch { throw new Error(`invalid-reddit-contract-fixture-json:${entry.name}`); }
    validateRedditContractFixture(fixture);
    if (seenSources.has(fixture.sourceSha256)) throw new Error("duplicate-reddit-contract-source");
    seenSources.add(fixture.sourceSha256);
    seenTypes.add(fixture.type);
  }
  const missing = requiredTypes.filter((type) => !seenTypes.has(type));
  if (missing.length) throw new Error(`missing-reddit-contract-fixtures:${missing.join(",")}`);
  return {files: entries.length, types: seenTypes.size};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let directory;
  let manifest;
  const usage = () => new Error("usage: validate-reddit-contract-fixtures.mjs [directory] [--manifest devvit.json]");
  for (let index = 0; index < args.length; index++) {
    if (args[index] === "--manifest") {
      if (manifest || !args[index + 1] || args[index + 1].startsWith("-")) throw usage();
      manifest = args[++index];
    } else {
      if (directory || args[index].startsWith("-")) throw usage();
      directory = args[index];
    }
  }
  const capabilities = manifest
    ? requiredDeploymentContracts(JSON.parse(await readFile(path.resolve(manifest), "utf8"))) : undefined;
  const requiredTypes = capabilities?.requiredTypes ?? [...FIXTURE_TYPES];
  console.log(`Required Reddit contract types: ${requiredTypes.join(", ")}`);
  const result = await validateRedditContractFixtureDirectory(
    path.resolve(directory ?? "docs/reddit/evidence/reddit-contracts"), capabilities);
  console.log(`Reddit contract fixtures passed: ${result.files} files covering ${result.types} captured types`);
}
