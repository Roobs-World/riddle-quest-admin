const fields = {
  route: ["Advertising route", {"provider-native": "Provider advertising", "google-h5": "Google AdSense H5", "admob-native": "Native Google AdMob", "excluded": "External advertising excluded", "unverified": "Route unverified"}],
  integration: ["Implementation", {absent: "Not implemented", "source-only": "Source prepared", "artifact-verified": "Exact artifact checked", unverified: "Unverified"}],
  configuration: ["Configuration", {disabled: "Disabled", "test-only": "Test configuration only", "candidate-configured": "Local candidate configured", "production-configured": "Production configuration recorded", unverified: "Unverified"}],
  verification: ["Execution evidence", {"not-run": "Not run", "local-tests": "Local tests only", "device-test": "Device test observed", "provider-test": "Provider test observed", unverified: "Unverified"}],
  approval: ["Production approval", {unverified: "Unverified", pending: "Provider review pending", approved: "Explicit approval recorded", "not-required": "Not required by documented contract", excluded: "Excluded by destination policy"}],
  serving: ["Ad serving", {disabled: "Disabled", "test-only": "Test ads only", unverified: "Unverified", verified: "Production delivery observed"}],
};
const escape = value => String(value ?? "").replace(/[&<>"']/gu, character => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[character]);
const https = value => {try {const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password;} catch {return false;}};

export function validateAdvertising(target) {
  const ads = target.advertising;
  if (ads === undefined) return;
  if (!ads || Object.keys(ads).some(key => !Object.hasOwn(fields, key))) throw new Error(`Invalid advertising record: ${target.id}`);
  for (const [key, [, states]] of Object.entries(fields)) {
    const record = ads[key];
    if (!record || !Object.hasOwn(states, record.status) || typeof record.note !== "string" || !record.note.trim() ||
        typeof record.observedAt !== "string" || !Number.isFinite(Date.parse(record.observedAt)) || !https(record.sourceUrl)) {
      throw new Error(`Unproven advertising field: ${target.id}.${key}`);
    }
  }
  const observedExecution = ["device-test", "provider-test"].includes(ads.verification.status);
  if (ads.serving.status === "verified" && (!observedExecution || ads.configuration.status !== "production-configured" ||
      !["approved", "not-required"].includes(ads.approval.status) || ads.integration.status !== "artifact-verified")) {
    throw new Error(`Production ad serving lacks prerequisites: ${target.id}`);
  }
  if (ads.serving.status === "test-only" && (!observedExecution || ads.integration.status !== "artifact-verified" ||
      !["test-only", "production-configured"].includes(ads.configuration.status))) {
    throw new Error(`Test ad serving lacks observed delivery: ${target.id}`);
  }
  if (ads.route.status === "excluded" && (ads.serving.status !== "disabled" || ads.configuration.status !== "disabled")) {
    throw new Error(`Excluded target cannot serve ads: ${target.id}`);
  }
}

export function advertisingSearch(target) {
  return target.advertising ? Object.values(target.advertising).map(record => `${record.status} ${record.note}`).join(" ") : "";
}

export function advertisingMarkup(target) {
  const ads = target.advertising;
  if (!ads) return "";
  return `<details class="advertising"><summary>Advertising evidence · ${escape(fields.serving[1][ads.serving.status])}</summary><div class="detail-body"><p>Implementation, approval and delivery are separate observations.</p><dl class="metric-list">${Object.entries(fields).map(([key, [label, states]]) => {
    const record = ads[key];
    return `<div><dt>${escape(label)}</dt><dd><strong>${escape(states[record.status])}</strong><br>${escape(record.note)}<br><small>Observed ${escape(record.observedAt)} · <a href="${escape(record.sourceUrl)}" target="_blank" rel="noopener noreferrer">Evidence ↗</a></small></dd></div>`;
  }).join("")}</dl></div></details>`;
}
