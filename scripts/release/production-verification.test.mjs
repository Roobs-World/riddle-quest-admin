import assert from "node:assert/strict";
import {access, readFile} from "node:fs/promises";
import test from "node:test";

const root = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"));

test("default builds and production verification stay within the Reddit client and Devvit package", () => {
  assert.equal(root.scripts.build, "pnpm build:reddit");
  assert.equal(root.scripts["build:web"], "pnpm build:reddit");
  const command = root.scripts["verify:production"];
  assert.match(command, /pnpm build:reddit/u);
  assert.match(command, /pnpm check:types:shared/u);
  assert.doesNotMatch(command, /firebase-functions|build:shared|prepare:firebase|build:(?:jest|facebook)|release:|deploy:/u);
  for (const target of ["jest", "facebook"]) {
    for (const operation of ["build", "release"]) {
      assert.equal(root.scripts[`${operation}:${target}`], undefined);
    }
  }
  assert.equal(typeof root.devDependencies.jest, "string");
});

test("Reddit readiness is manual, confirmed, and excludes backend builds and release actions", async () => {
  const workflow = await readFile(new URL("../../.github/workflows/production-readiness.yml", import.meta.url), "utf8");
  assert.match(workflow, /workflow_dispatch:/u);
  assert.match(workflow, /confirm_runner_usage:[\s\S]*default: false/u);
  assert.match(workflow, /if: github.ref == 'refs\/heads\/reddit' && inputs.confirm_runner_usage/u);
  assert.match(workflow, /  reddit-readiness:/u);
  for (const script of ["check:security", "check:monetization", "check:types:shared", "build:reddit", "audit:reddit-artifact", "validate:w3c"]) {
    assert.equal(typeof root.scripts[script], "string");
    assert.ok(workflow.includes(`run: pnpm ${script}`));
  }
  assert.doesNotMatch(workflow, /^  (?:push|pull_request|schedule):/mu);
  assert.doesNotMatch(workflow, /firebase-functions|build:shared|prepare:firebase|platforms\/web\/(?:jest|facebook)|pnpm (?:release|deploy):/u);
});

test("retained release workflow is explicitly gated and has no removed gaming-platform adapters", async () => {
  const workflow = await readFile(new URL("../../.github/workflows/release-all-platforms.yml", import.meta.url), "utf8");
  assert.match(workflow, /workflow_dispatch:/u);
  assert.match(workflow, /confirm_runner_usage:[\s\S]*default: false/u);
  assert.match(workflow, /inputs.confirm_runner_usage/u);
  assert.doesNotMatch(workflow, /^  (?:push|pull_request|schedule):/mu);
  assert.doesNotMatch(workflow, /release:(?:jest|facebook)|run-platform-release\.mjs (?:jest|facebook)|jest-production/u);
  assert.match(workflow, /run-platform-release\.mjs reddit/u);
  assert.match(workflow, /run-platform-release\.mjs youtube/u);
  await assert.rejects(access(new URL("../../.github/workflows/deploy-jest.yml", import.meta.url)), {code: "ENOENT"});
});
