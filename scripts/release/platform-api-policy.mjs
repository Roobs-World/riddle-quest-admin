const unverified = Object.freeze({
  status: "unverified",
  requirement: "Verify and integrate the destination's relevant supported APIs before deployment; this artifact is for review only.",
});

/** Source integration is distinct from exact-artifact checks and provider approval. */
export function platformApiPolicy(plan) {
  if (!plan.platformApi || plan.platformApi.status === "unverified") return unverified;
  const api = plan.platformApi;
  if (!["integrated", "not-required"].includes(api.status) ||
      typeof api.contract !== "string" || !/^docs\/[a-z0-9/_-]+\.md$/u.test(api.contract) ||
      api.contract.split("/").includes("..") ||
      typeof api.runtime !== "string" || !api.runtime.trim() ||
      typeof api.auditCommand !== "string" || !api.auditCommand.trim()) {
    throw new Error(`Invalid platform API contract for ${plan.target}`);
  }
  if (plan.delivery?.startsWith("neutral-") && api.status === "integrated") {
    throw new Error(`A neutral handoff cannot claim a native API integration: ${plan.target}`);
  }
  return Object.freeze({...api});
}

/** Unknown API readiness may produce a review archive, never an automated deployment. */
export function assertPlatformApiReleaseBoundary(plan) {
  const api = platformApiPolicy(plan);
  if (api.status === "unverified" && !plan.boundary?.startsWith("local-")) {
    throw new Error(`Platform API integration must be verified before deploying ${plan.target}`);
  }
  return api;
}
