import assert from "node:assert/strict";
import test from "node:test";
import {mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import path from "node:path";
import {uploadRedditPlaytest} from "./upload-reddit-playtest.mjs";
import {resolveRedditPlaytestArgs} from "./resolve-reddit-playtest.mjs";
import {assertNoUnresolvedLegacyPlaytests} from "./release/transport-journal.mjs";

const fixture = context => {
  const directory = mkdtempSync(path.join(tmpdir(), "rq-reddit-playtest-"));
  context.after(() => rmSync(directory, {recursive: true, force: true}));
  return directory;
};

test("legacy upload requires an exact candidate hash before it can reach any provider call", async () => {
  for (const args of [[], ["0.0.1.24"], ["0.0.1.24", "bad"], ["0.0.2", "a".repeat(64)]]) {
    await assert.rejects(uploadRedditPlaytest(args), /candidate-sha256|explicit unused/u);
  }
});

test("bare playtest exits without starting a mutable watcher or upload", () => {
  const result = spawnSync("pnpm", ["--filter", "@riddle-quest/reddit-app", "playtest"], {encoding: "utf8"});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Direct Reddit upload is disabled/u);
});

test("legacy uncertainty blocks the new transport until exact-version resolution preserves original evidence", context => {
  const directory = fixture(context);
  const base = {schemaVersion: 1, provider: "reddit", intent: "private-bootstrap", version: "0.0.1.24"};
  const attempt = JSON.stringify({...base, startedAt: new Date().toISOString()});
  writeFileSync(path.join(directory, "playtest-attempt-0.0.1.24.json"), attempt);
  assert.throws(() => assertNoUnresolvedLegacyPlaytests(directory), /Unresolved/u);
  assert.throws(() => resolveRedditPlaytestArgs(["0.0.1.24", "accepted", "--confirm-version", "0.0.1.25"], directory), /matching/u);
  resolveRedditPlaytestArgs(["0.0.1.24", "confirmed-absent", "--confirm-version", "0.0.1.24"], directory);
  assert.doesNotThrow(() => assertNoUnresolvedLegacyPlaytests(directory));
  assert.equal(readFileSync(path.join(directory, "playtest-attempt-0.0.1.24.json"), "utf8"), attempt);
  assert.equal(readdirSync(directory).length, 2);
});

test("orphaned legacy acceptance cannot bypass the shared transmission barrier", context => {
  const directory = fixture(context);
  writeFileSync(path.join(directory, "playtest-outcome-0.0.1.24.json"), JSON.stringify({schemaVersion: 1, provider: "reddit", intent: "private-bootstrap", version: "0.0.1.24", status: "accepted"}));
  assert.throws(() => assertNoUnresolvedLegacyPlaytests(directory), /Orphaned/u);
});
