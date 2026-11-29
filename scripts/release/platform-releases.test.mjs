import assert from "node:assert/strict";
import {spawn, spawnSync} from "node:child_process";
import {mkdtemp, readFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import path from "node:path";
import test from "node:test";
import {
  formatPlatformReleasePlan,
  getPlatformReleasePlan,
  listPlatformReleasePlans,
  runAllPlatformReleases,
  runPlatformRelease,
} from "./platform-releases.mjs";

/** Identifies the post-adapter browser gameplay gate in recorded invocations. */
const isEndToEndGate = ({args}) => args[0] === "scripts/release/verify-packaged-games.mjs" || args.at(-1) === "test:reddit:playwright";

const expectedCommands = new Map([
  ["jest", ["--filter", "riddle-quest", "release:jest:timestamped"]],
  ["facebook", ["--filter", "riddle-quest", "release:facebook:handoff"]],
  ["youtube", ["--filter", "riddle-quest", "preflight:youtube-upload"]],
  ["reddit", ["--filter", "@riddle-quest/reddit-app", "release:candidate"]],
  ["netflix", ["build:netflix"]],
  ["yahoo", ["build:yahoo"]],
  ["gamesnacks", ["build:gamesnacks"]],
  ["itch", ["scripts/release/package-html5-platform.mjs", "itch"]],
  ["crazygames", ["scripts/release/package-html5-platform.mjs", "crazygames"]],
  ["newgrounds", ["scripts/release/package-html5-platform.mjs", "newgrounds"]],
  ["gamejolt", ["scripts/release/package-html5-platform.mjs", "gamejolt"]],
  ["coolmath", ["scripts/release/package-html5-platform.mjs", "coolmath"]],
  ["armor", ["scripts/release/package-html5-platform.mjs", "armor"]],
  ["gamepix", ["scripts/release/package-html5-platform.mjs", "gamepix"]],
  ["addictinggames", ["scripts/release/package-html5-platform.mjs", "addictinggames"]],
  ["htmlgames", ["scripts/release/package-html5-platform.mjs", "htmlgames"]],
  ["playkovo", ["scripts/release/package-html5-platform.mjs", "playkovo"]],
  ["kongregate", ["platforms/web/kongregate/scripts/prepare-kongregate-release.mjs"]],
  ["lagged", ["scripts/release/package-html5-platform.mjs", "lagged"]],
  ["gamedistribution", ["scripts/release/package-html5-platform.mjs", "gamedistribution"]],
  ["gamemonetize", ["scripts/release/package-html5-platform.mjs", "gamemonetize"]],
  ["yandex", ["scripts/release/package-html5-platform.mjs", "yandex"]],
  ["telegram", ["scripts/release/package-html5-platform.mjs", "telegram"]],
  ["y8", ["scripts/release/package-html5-platform.mjs", "y8"]],
  ["playgama", ["scripts/release/package-html5-platform.mjs", "playgama"]],
  ["amazon", ["scripts/release/package-html5-platform.mjs", "amazon"]],
  ["jiogames", ["scripts/release/package-html5-platform.mjs", "jiogames"]],
  ["famobi", ["scripts/release/package-html5-platform.mjs", "famobi"]],
  ["gamepush", ["scripts/release/package-html5-platform.mjs", "gamepush"]],
  ["softgames", ["scripts/release/package-html5-platform.mjs", "softgames"]],
  ["wgplayground", ["scripts/release/package-html5-platform.mjs", "wgplayground"]],
  ["miniplay", ["scripts/release/package-html5-platform.mjs", "miniplay"]],
  ["kizi", ["scripts/release/package-html5-platform.mjs", "kizi"]],
  ["huawei", ["scripts/release/package-html5-platform.mjs", "huawei"]],
  ["gameflare", ["scripts/release/package-html5-platform.mjs", "gameflare"]],
  ["shockwave", ["scripts/release/package-html5-platform.mjs", "shockwave"]],
  ["airconsole", ["scripts/release/package-html5-platform.mjs", "airconsole"]],
  ["world", ["scripts/release/package-html5-platform.mjs", "world"]],
  ["farcaster", ["scripts/release/package-html5-platform.mjs", "farcaster"]],
  ["pi", ["scripts/release/package-html5-platform.mjs", "pi"]],
  ["minipay", ["scripts/release/package-html5-platform.mjs", "minipay"]],
  ["zoom", ["scripts/release/package-html5-platform.mjs", "zoom"]],
  ["miro", ["scripts/release/package-html5-platform.mjs", "miro"]],
  ["greenhouse", ["scripts/release/package-html5-platform.mjs", "greenhouse"]],
  ["ozogames", ["scripts/release/package-html5-platform.mjs", "ozogames"]],
  ["slowden", ["scripts/release/package-html5-platform.mjs", "slowden"]],
  ["noadsgames", ["scripts/release/package-html5-platform.mjs", "noadsgames"]],
  ["yalgames", ["scripts/release/package-html5-platform.mjs", "yalgames"]],
  ["rando", ["scripts/release/package-html5-platform.mjs", "rando"]],
]);
const expectedRunbooks = new Map([
  ["jest", "docs/jest/jest-html5-operations.md"],
  ["facebook", "docs/facebook/facebook-instant-games-operations.md"],
  ["youtube", "docs/youtube/youtube-playables-operations.md"],
  ["reddit", "docs/reddit/reddit-games-operations.md"],
  ["netflix", "docs/common/releases/netflix-yahoo-candidate-builds.md"],
  ["yahoo", "docs/common/releases/netflix-yahoo-candidate-builds.md"],
  ["gamesnacks", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["itch", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["crazygames", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["newgrounds", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["gamejolt", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["coolmath", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["armor", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["gamepix", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["addictinggames", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["htmlgames", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["playkovo", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["kongregate", "docs/kongregate/kongregate-release.md"],
  ["lagged", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["gamedistribution", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["gamemonetize", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["yandex", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["telegram", "docs/common/releases/research/html5-publishing-platforms-2026-09-20.md"],
  ["y8", "docs/common/releases/research/additional-html5-release-targets-2026-09-21.md"],
  ["playgama", "docs/common/releases/research/additional-html5-release-targets-2026-09-21.md"],
  ["amazon", "docs/common/releases/research/additional-html5-release-targets-2026-09-21.md"],
  ["jiogames", "docs/common/releases/research/additional-html5-release-targets-2026-09-21.md"],
  ["famobi", "docs/common/releases/research/further-html5-release-targets-2026-09-21.md"],
  ["gamepush", "docs/common/releases/research/further-html5-release-targets-2026-09-21.md"],
  ["softgames", "docs/common/releases/research/further-html5-release-targets-2026-09-21.md"],
  ["wgplayground", "docs/common/releases/research/further-html5-release-targets-2026-09-21.md"],
  ["miniplay", "docs/common/releases/research/additional-release-targets-round-3-2026-09-21.md"],
  ["kizi", "docs/common/releases/research/additional-release-targets-round-3-2026-09-21.md"],
  ["huawei", "docs/common/releases/research/additional-release-targets-round-3-2026-09-21.md"],
  ["gameflare", "docs/common/releases/research/additional-release-targets-round-4-2026-09-21.md"],
  ["shockwave", "docs/common/releases/research/additional-release-targets-round-4-2026-09-21.md"],
  ["airconsole", "docs/common/releases/research/additional-release-targets-round-5-2026-09-21.md"],
  ["world", "docs/common/releases/research/additional-release-targets-round-5-2026-09-21.md"],
  ["farcaster", "docs/common/releases/research/additional-release-targets-round-5-2026-09-21.md"],
  ["pi", "docs/common/releases/research/additional-release-targets-round-6-2026-09-21.md"],
  ["minipay", "docs/common/releases/research/additional-release-targets-round-6-2026-09-21.md"],
  ["zoom", "docs/common/releases/research/additional-release-targets-round-7-2026-09-21.md"],
  ["miro", "docs/common/releases/research/additional-release-targets-round-8-2026-09-21.md"],
  ["greenhouse", "docs/common/releases/research/additional-release-targets-round-9-2026-09-21.md"],
  ["ozogames", "docs/common/releases/research/additional-release-targets-round-9-2026-09-21.md"],
  ["slowden", "docs/common/releases/research/additional-release-targets-round-9-2026-09-21.md"],
  ["noadsgames", "docs/common/releases/research/additional-release-targets-round-10-2026-09-21.md"],
  ["yalgames", "docs/common/releases/research/additional-release-targets-round-11-2026-09-21.md"],
  ["rando", "docs/common/releases/research/additional-release-targets-round-12-2026-09-21.md"],
]);

test("the public interface exposes one isolated canonical command per release target", () => {
  const plans = listPlatformReleasePlans();
  assert.deepEqual(plans.map(({target}) => target), ["jest", "facebook", "youtube", "reddit", "netflix", "yahoo", "gamesnacks", "itch", "crazygames", "newgrounds", "gamejolt", "coolmath", "armor", "gamepix", "addictinggames", "htmlgames", "playkovo", "kongregate", "lagged", "gamedistribution", "gamemonetize", "yandex", "telegram", "y8", "playgama", "amazon", "jiogames", "famobi", "gamepush", "softgames", "wgplayground", "miniplay", "kizi", "huawei", "gameflare", "shockwave", "airconsole", "world", "farcaster", "pi", "minipay", "zoom", "miro", "greenhouse", "ozogames", "slowden", "noadsgames", "yalgames", "rando"]);
  for (const plan of plans) {
    assert.equal(plan.publicCommand, `pnpm release:${plan.target}`);
    assert.equal("command" in plan, false);
    assert.equal(plan.runbook, expectedRunbooks.get(plan.target));
  }
  assert.equal(plans.some(({target}) => target === "all"), false);
});

test("the root package exposes target releases and one combined release command", async () => {
  const packageJson = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"));
  for (const target of ["jest", "facebook", "youtube", "reddit", "netflix", "yahoo", "gamesnacks", "itch", "crazygames", "newgrounds", "gamejolt", "coolmath", "armor", "gamepix", "addictinggames", "htmlgames", "playkovo", "kongregate", "lagged", "gamedistribution", "gamemonetize", "yandex", "telegram", "y8", "playgama", "amazon", "jiogames", "famobi", "gamepush", "softgames", "wgplayground", "miniplay", "kizi", "huawei", "gameflare", "shockwave", "airconsole", "world", "farcaster", "pi", "minipay", "zoom", "miro", "greenhouse", "ozogames", "slowden"]) {
    assert.equal(
      packageJson.scripts[`release:${target}`],
      `node scripts/release/run-platform-release.mjs ${target}`,
    );
  }
  assert.equal(packageJson.scripts["release:all"], "node scripts/release/run-platform-release.mjs all");
  assert.equal(packageJson.scripts["preflight:all-platforms"], "pnpm verify:all-targets && pnpm release:plan");
  assert.match(packageJson.scripts["verify:all-targets"], /^pnpm check:security\b/u);
});

test("target plans preserve distinct external effects", () => {
  assert.equal(getPlatformReleasePlan("jest").boundary, "remote-active-on-ready");
  assert.match(getPlatformReleasePlan("jest").externalEffect, /activates the exact build/u);
  assert.match(getPlatformReleasePlan("jest").externalEffect, /never.*publishes it/u);
  assert.equal(getPlatformReleasePlan("facebook").boundary, "local-immutable-handoff");
  assert.match(getPlatformReleasePlan("facebook").externalEffect, /^None;/u);
  assert.equal(getPlatformReleasePlan("youtube").boundary, "local-manual-handoff");
  assert.match(getPlatformReleasePlan("youtube").externalEffect, /^None;/u);
  assert.equal(getPlatformReleasePlan("reddit").boundary, "local-immutable-handoff");
  assert.match(getPlatformReleasePlan("reddit").externalEffect, /^None;/u);
  assert.equal(getPlatformReleasePlan("netflix").boundary, "local-validated-artifact");
  assert.equal(getPlatformReleasePlan("yahoo").boundary, "local-validated-artifact");
  assert.equal(getPlatformReleasePlan("gamesnacks").boundary, "local-immutable-handoff");
  assert.equal(getPlatformReleasePlan("itch").boundary, "local-immutable-handoff");
  assert.equal(getPlatformReleasePlan("crazygames").boundary, "local-manual-handoff");
  assert.equal(getPlatformReleasePlan("newgrounds").boundary, "local-manual-handoff");
  assert.throws(() => getPlatformReleasePlan("all"), /Unknown release target/u);
});

test("standalone web and PWA destinations cannot dispatch a build through either release interface", async () => {
  const packageJson = JSON.parse(await readFile(new URL("../../package.json", import.meta.url), "utf8"));
  for (const target of ["web", "pwa", "microsoft-pwa", "pwa-directory", "pwastore"]) {
    let invoked = false;
    assert.throws(() => getPlatformReleasePlan(target), /Unknown release target/u);
    await assert.rejects(runPlatformRelease(target, {
      commandRunner: async () => { invoked = true; }, log: () => {},
    }), /Unknown release target/u);
    assert.equal(invoked, false);
    assert.equal(packageJson.scripts[`release:${target}`], undefined);
    assert.equal(packageJson.scripts[`deploy:${target}`], undefined);
  }
  assert.equal(packageJson.scripts["release:html5"], undefined);
});

test("the combined release verifies once before running every adapter", async () => {
  const invocations = [];
  const results = await runAllPlatformReleases({
    commandRunner: async (command) => invocations.push(command),
    environment: {},
    log: () => {},
  });
  assert.deepEqual(invocations[0].args, ["verify:all-targets"]);
  assert.equal(invocations.filter(({args}) => args[0] === "prepare:html5-handoffs").length, 1);
  assert.equal(invocations.find(({args}) => args[1] === "itch").environment.HTML5_SOURCE_PREPARED, "1");
  /** Every packaged adapter is followed directly by gameplay against its own artifact. */
  const packagedGates = invocations.flatMap((invocation, index) => invocation.args[0] === "scripts/release/verify-packaged-games.mjs"
    ? [{target: invocation.args.at(-1), previous: invocations[index - 1].args}] : []);
  assert.deepEqual(packagedGates.map(({target}) => target).sort(), listPlatformReleasePlans().map(({target}) => target)
    .filter(target => !["jest", "youtube", "facebook", "reddit"].includes(target)).sort());
  for (const {target, previous} of packagedGates) assert.deepEqual(previous, expectedCommands.get(target));
  /** Reddit plays its freshly staged build after the candidate is prepared. */
  const redditGate = invocations.findIndex(({args}) => args.at(-1) === "test:reddit:playwright");
  assert.deepEqual(invocations[redditGate - 1].args, expectedCommands.get("reddit"));
  assert.equal(invocations[redditGate].environment.PORTAL_USE_EXISTING_BUILD, "1");
  assert.deepEqual(invocations.slice(1).filter(({args}) => args[0] !== "prepare:html5-handoffs").filter(command => !isEndToEndGate(command)).map(({args}) => args), [
    expectedCommands.get("jest"),
    expectedCommands.get("facebook"),
    expectedCommands.get("youtube"),
    expectedCommands.get("reddit"),
    expectedCommands.get("netflix"),
    expectedCommands.get("yahoo"),
    expectedCommands.get("gamesnacks"),
    expectedCommands.get("itch"),
    expectedCommands.get("crazygames"),
    expectedCommands.get("newgrounds"),
    expectedCommands.get("gamejolt"),
    expectedCommands.get("coolmath"),
    expectedCommands.get("armor"),
    expectedCommands.get("gamepix"),
    expectedCommands.get("addictinggames"),
    expectedCommands.get("htmlgames"),
    expectedCommands.get("playkovo"),
    expectedCommands.get("kongregate"),
    expectedCommands.get("lagged"),
    expectedCommands.get("gamedistribution"),
    expectedCommands.get("gamemonetize"),
    expectedCommands.get("yandex"),
    expectedCommands.get("telegram"),
    expectedCommands.get("y8"),
    expectedCommands.get("playgama"),
    expectedCommands.get("amazon"),
    expectedCommands.get("jiogames"),
    expectedCommands.get("famobi"),
    expectedCommands.get("gamepush"),
    expectedCommands.get("softgames"),
    expectedCommands.get("wgplayground"),
    expectedCommands.get("miniplay"),
    expectedCommands.get("kizi"),
    expectedCommands.get("huawei"),
    expectedCommands.get("gameflare"),
    expectedCommands.get("shockwave"),
    expectedCommands.get("airconsole"),
    expectedCommands.get("world"),
    expectedCommands.get("farcaster"),
    expectedCommands.get("pi"),
    expectedCommands.get("minipay"),
    expectedCommands.get("zoom"),
    expectedCommands.get("miro"),
    expectedCommands.get("greenhouse"),
    expectedCommands.get("ozogames"),
    expectedCommands.get("slowden"),
    expectedCommands.get("noadsgames"),
    expectedCommands.get("yalgames"),
    expectedCommands.get("rando"),
  ]);
  assert.deepEqual(results.map(({target}) => target), ["jest", "facebook", "youtube", "reddit", "netflix", "yahoo", "gamesnacks", "itch", "crazygames", "newgrounds", "gamejolt", "coolmath", "armor", "gamepix", "addictinggames", "htmlgames", "playkovo", "kongregate", "lagged", "gamedistribution", "gamemonetize", "yandex", "telegram", "y8", "playgama", "amazon", "jiogames", "famobi", "gamepush", "softgames", "wgplayground", "miniplay", "kizi", "huawei", "gameflare", "shockwave", "airconsole", "world", "farcaster", "pi", "minipay", "zoom", "miro", "greenhouse", "ozogames", "slowden", "noadsgames", "yalgames", "rando"]);
});

test("the Facebook adapter performs only the local preflight and immutable handoff", async () => {
  const portalPackage = JSON.parse(await readFile(
    new URL("../../package.json", import.meta.url),
    "utf8",
  ));
  assert.equal(
    portalPackage.scripts["release:facebook:handoff"],
    "pnpm preflight:facebook-upload && pnpm facebook:draft begin",
  );
  assert.equal(
    portalPackage.scripts["preflight:facebook-upload"],
    "pnpm build:facebook && pnpm test:facebook:playwright && node platforms/web/facebook/scripts/prepare-facebook-draft.mjs",
  );
  assert.equal(portalPackage.scripts["facebook:draft"], "node platforms/web/facebook/scripts/facebook-draft-evidence.mjs");

  const invocations = [];
  const result = await runPlatformRelease("facebook", {
    commandRunner: async (command) => invocations.push(command),
    log: () => {},
  });
  assert.equal(invocations.length, 1);
  assert.equal(invocations[0].executable, "pnpm");
  assert.deepEqual(invocations[0].args, expectedCommands.get("facebook"));
  assert.deepEqual(result, {
    target: "facebook",
    status: "handoff-ready",
    boundary: "local-immutable-handoff",
    platformApi: {
      status: "integrated",
      runtime: "Facebook Instant Games SDK",
      contract: "docs/facebook/facebook-instant-games-operations.md",
      auditCommand: "pnpm audit:facebook-artifact",
    },
  });
  assert.match(getPlatformReleasePlan("facebook").externalEffect, /^None;/u);
});

test("dry runs describe a target without invoking its adapter", async () => {
  const lines = [];
  let invoked = false;
  const result = await runPlatformRelease("youtube", {
    dryRun: true,
    commandRunner: async () => { invoked = true; },
    log: (line) => lines.push(line),
  });
  assert.equal(invoked, false);
  assert.deepEqual(result, {target: "youtube", status: "planned", boundary: "local-manual-handoff"});
  assert.match(lines.join("\n"), /no build, upload, package, or publish action/u);
});

test("execution delegates once, plays the produced artifact, then reports the platform handoff", async () => {
  const invocations = [];
  const lines = [];
  const result = await runPlatformRelease("reddit", {
    commandRunner: async (command) => invocations.push(command),
    log: (line) => lines.push(line),
  });
  assert.equal(invocations.length, 2);
  assert.equal(invocations[0].executable, "pnpm");
  assert.deepEqual(invocations[0].args, expectedCommands.get("reddit"));
  assert.deepEqual(invocations[1].args, ["--filter", "riddle-quest", "test:reddit:playwright"]);
  assert.equal(result.status, "handoff-ready");
  assert.match(lines.join("\n"), /immutable Reddit handoff|Release handoff ready/u);
});

test("a failed artifact gameplay gate never reports a handoff as ready", async () => {
  const lines = [];
  await assert.rejects(runPlatformRelease("itch", {
    commandRunner: async ({args}) => {
      if (args[0] === "scripts/release/verify-packaged-games.mjs") throw new Error("FAIL itch: solve");
    },
    log: (line) => lines.push(line),
  }), /FAIL itch/u);
  assert.doesNotMatch(lines.join("\n"), /Release handoff ready/u);
});

test("the canonical Jest adapter refuses ambient overrides of its fixed activation policy", async () => {
  for (const environment of [
    {JEST_UPLOAD_IS_ACTIVE: "true", JEST_CONFIRM_ACTIVATION: "game-id"},
    {JEST_UPLOAD_IS_ACTIVE: "false"},
    {JEST_CONFIRM_ACTIVATION: "game-id"},
  ]) {
    let invoked = false;
    await assert.rejects(runPlatformRelease("jest", {
      environment,
      commandRunner: async () => { invoked = true; },
      log: () => {},
    }), /activation-without-publication contract/u);
    assert.equal(invoked, false);
  }
});

test("the CLI rejects extra stages and supports a read-only plan", () => {
  const cli = fileURLToPath(new URL("./run-platform-release.mjs", import.meta.url));
  const environment = {...process.env};
  delete environment.NODE_TEST_CONTEXT;
  const plan = spawnSync(process.execPath, [cli, "jest", "--dry-run"], {encoding: "utf8", env: environment});
  assert.equal(plan.status, 0, plan.stderr);
  assert.match(plan.stdout, /remote-active-on-ready/u);
  assert.match(plan.stdout, /no build, upload, package, or publish action/u);

  const rejected = spawnSync(process.execPath, [cli, "reddit", "publish"], {encoding: "utf8", env: environment});
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /Unsupported release arguments: publish/u);
});

test("formatted plans always disclose command, effect, handoff, and runbook", () => {
  const text = formatPlatformReleasePlan(getPlatformReleasePlan("jest"));
  for (const label of ["Boundary:", "Action:", "External effect:", "Command:", "Handoff:", "Runbook:"]) {
    assert.match(text, new RegExp(label, "u"));
  }
  assert.doesNotMatch(text, /release:jest:timestamped/u);
});

test("the process adapter forwards termination and awaits child teardown", {timeout: 5_000}, async (context) => {
  if (process.platform === "win32") return;
  const directory = await mkdtemp(path.join(tmpdir(), "rq-release-signal-"));
  context.after(() => rm(directory, {recursive: true, force: true}));
  const markerPath = path.join(directory, "child-terminated");
  const moduleUrl = new URL("./platform-releases.mjs", import.meta.url).href;
  const childSource = [
    "const fs = require('node:fs');",
    "process.on('SIGTERM', () => {",
    "  fs.writeFileSync(process.env.RELEASE_SIGNAL_MARKER, 'terminated');",
    "  setTimeout(() => process.exit(0), 20);",
    "});",
    "console.log('release-child-ready');",
    "setInterval(() => {}, 1000);",
  ].join("\n");
  const runnerSource = [
    `import {runReleaseCommand} from ${JSON.stringify(moduleUrl)};`,
    "try {",
    `  await runReleaseCommand({executable: process.execPath, args: ["--eval", ${JSON.stringify(childSource)}], environment: {...process.env, RELEASE_SIGNAL_MARKER: ${JSON.stringify(markerPath)}}});`,
    "} catch (error) {",
    "  process.exitCode = error.exitCode ?? 1;",
    "}",
  ].join("\n");
  const environment = {...process.env};
  delete environment.NODE_TEST_CONTEXT;
  const runner = spawn(process.execPath, ["--input-type=module", "--eval", runnerSource], {
    env: environment,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const result = await new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    let signalled = false;
    const timeout = setTimeout(() => {
      runner.kill("SIGKILL");
      reject(new Error(`release runner did not stop after SIGTERM; stdout=${stdout} stderr=${stderr}`));
    }, 3_000);
    runner.stdout.on("data", (chunk) => {
      stdout += chunk;
      if (!signalled && stdout.includes("release-child-ready")) {
        signalled = true;
        runner.kill("SIGTERM");
      }
    });
    runner.stderr.on("data", (chunk) => { stderr += chunk; });
    runner.once("error", (error) => {
      clearTimeout(timeout);
      reject(error);
    });
    runner.once("close", (code, signal) => {
      clearTimeout(timeout);
      resolve({code, signal, stdout, stderr, signalled});
    });
  });
  assert.equal(result.signalled, true, result.stderr);
  assert.deepEqual({code: result.code, signal: result.signal}, {code: 143, signal: null});
  assert.equal(await readFile(markerPath, "utf8"), "terminated");
});
