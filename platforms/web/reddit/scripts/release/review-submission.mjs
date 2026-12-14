import {createRequire} from "node:module";
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import path from "node:path";
import {sha256} from "./devvit-cli.mjs";

/** A review request is not hosted acceptance or permission to make a build public. */
export function reviewSubmissionReport({config, account, capabilities, customPostCapability, paymentsCapability}) {
  if (config.name !== "riddle-quest" || config.permissions?.payments !== false ||
    !Array.isArray(capabilities) || !capabilities.includes(customPostCapability) || capabilities.includes(paymentsCapability)) {
    throw new Error("Review submission requires the Riddle Quest custom-post bundle with payments disabled");
  }
  const domains = config.permissions?.http?.domains ?? [];
  const fetchDomains = account.configuredFetchDomains;
  if (account.ownerVerified !== true || !Array.isArray(fetchDomains) || fetchDomains.length !== domains.length ||
    domains.some(domain => fetchDomains.filter(row => row.domain === domain).length !== 1) ||
    fetchDomains.some(row => !["APPROVED", "PENDING"].includes(row.status))) {
    throw new Error("Review submission requires owned app and known approved or pending configured fetch requests");
  }
  return {intent: "public-listing-review", requestedVisibility: "PUBLIC", mandatoryReviewCapability: "CUSTOM_POST",
    paymentsEnabled: false, fetchApprovalObservedAt: account.fetchApprovalObservedAt,
    fetchDomains: fetchDomains.map(row => ({...row})),
    hostedAcceptance: "not-asserted", publicAvailability: "not-established",
    remaining: ["Reddit review decision", ...(fetchDomains.some(row => row.status === "PENDING") ? ["Configured fetch-domain approval"] : []),
      "Exact hosted gameplay and role/device acceptance"]};
}

/** Uses the same pinned compiler/capability mapper as publish to require Reddit review. */
export async function assertReviewSubmission({stage, cli, account}) {
  const require = createRequire(path.join(cli.cliRoot, "package.json"));
  const moduleFiles = {
    bundler: path.join(cli.cliRoot, "dist/util/Bundler.js"),
    project: path.join(cli.cliRoot, "dist/util/project.js"),
    capabilities: require.resolve("@devvit/shared-types/AppCapabilities.js"),
    nutrition: require.resolve("@devvit/protos/json/devvit/dev_portal/nutrition/nutrition.js"),
  };
  const [{Bundler}, {Project}, {appCapabilitiesFromBundle}, {NutritionCategory}] = await Promise.all(
    Object.values(moduleFiles).map(file => import(pathToFileURL(file).href)),
  );
  const project = await Project.new(stage.root, "devvit.json", "Dynamic");
  const bundler = new Bundler();
  let bundles;
  try {
    bundles = await bundler.bundle(project, {name: "main", owner: "review-preflight", version: stage.manifest.version});
  } finally { await bundler.dispose(); }
  if (bundles.length !== 1 || typeof bundles[0].server?.code !== "string" ||
    sha256(Buffer.from(bundles[0].server.code)) !== stage.manifest.serverSha256) {
    throw new Error("Review capability inspection changed or failed to identify the exact server bundle");
  }
  const report = reviewSubmissionReport({config: stage.config, account,
    capabilities: appCapabilitiesFromBundle(bundles[0]),
    customPostCapability: NutritionCategory.CUSTOM_POST, paymentsCapability: NutritionCategory.PAYMENTS});
  return {...report, capabilityInspection: Object.fromEntries(await Promise.all(Object.entries(moduleFiles)
    .map(async ([name, file]) => [name, sha256(await readFile(file))])))};
}
