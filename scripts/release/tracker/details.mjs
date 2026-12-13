const escape = value => String(value ?? "").replace(/[&<>"']/gu, character => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[character]);
const link = (url, label) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} ↗</a>`;
const date = value => typeof value === "string" && Number.isFinite(Date.parse(value));
const url = value => { try { const parsed = new URL(value); return parsed.protocol === "https:" && !parsed.username && !parsed.password; } catch { return false; } };
const number = value => Number(value).toLocaleString("en-GB");

export function validateTrackerDetails(target) {
  if (!url(target.branch.url) || target.branch.url !== `https://github.com/Roobs-World/riddle-quest-admin/tree/${target.branch.name.split("/").map(encodeURIComponent).join("/")}`) throw new Error(`Missing exact branch link: ${target.id}`);
  const withheld = target.website?.status === "withheld";
  if (withheld && (target.live?.status !== "not-live" || target.live.url !== null || target.website.url !== null ||
      target.account.dashboard?.url !== null || !date(target.website.observedAt))) throw new Error(`Withheld destination needs a dated decision and no game or dashboard URLs: ${target.id}`);
  for (const [label, record, allowed] of [["dashboard", target.account.dashboard, ["unverified", "activation-required", "verified-active"]], ["website", target.website, ["unverified", "reported", "verified-public", "withheld"]]]) {
    if (!record || !allowed.includes(record.status) || !record.note) throw new Error(`Invalid ${target.id}.${label}`);
    if (record.url !== null && !url(record.url)) throw new Error(`Invalid ${target.id}.${label} URL`);
    if (record.status !== "unverified" && record.status !== "withheld" && ((!withheld && !record.url) || !date(record.observedAt) || !url(record.sourceUrl))) throw new Error(`Unproven ${target.id}.${label}`);
  }
  if (target.website.status === "verified-public" && (target.live.status !== "verified-live" || target.website.url !== target.live.url)) throw new Error(`Conflicting public link: ${target.id}`);
  const identifiers = new Set();
  for (const metric of target.metrics) {
    if (identifiers.has(metric.id) || !metric.label || !metric.unit || !metric.period?.label || !metric.source?.label || !metric.note) throw new Error(`Incomplete metric: ${target.id}`);
    identifiers.add(metric.id);
    if (!["available", "unavailable"].includes(metric.status)) throw new Error(`Invalid metric status: ${target.id}`);
    if (metric.status === "available" && (!Number.isFinite(metric.value) || !date(metric.observedAt) || !url(metric.source.url))) throw new Error(`Unproven metric: ${target.id}.${metric.id}`);
    if (metric.status === "unavailable" && metric.value !== null) throw new Error(`Unavailable metrics must be null: ${target.id}`);
  }
  const distribution = target.distribution;
  if (!distribution || !["exported", "review-only", "blocked", "unavailable"].includes(distribution.status) || !distribution.note) throw new Error(`Missing dist status: ${target.id}`);
  if (distribution.latestPath && !new RegExp(`^dist/${target.id}/[a-f0-9]{40}/[a-f0-9]{64}$`, "u").test(distribution.latestPath)) throw new Error(`Unsafe export path: ${target.id}`);
}

export function detailsMarkup(target) {
  const dashboard = target.account.dashboard;
  const website = target.website;
  const access = dashboard.status === "verified-active" ? "Verified account access" : dashboard.status === "activation-required" ? "Account activation required" : "Dashboard access unverified";
  return `<section class="verified-links" aria-label="Verified links"><p><strong>${escape(access)}</strong>${dashboard.url ? `<br>${link(dashboard.url, dashboard.status === "verified-active" ? "Open account dashboard" : "Open observed activation entry")}` : ""}<br><small>${escape(dashboard.note)}${dashboard.observedAt ? ` · Observed ${escape(dashboard.observedAt)}` : ""}</small></p><p><strong>${website.status === "verified-public" ? "Verified public website" : website.status === "reported" ? "Reported website" : website.status === "withheld" ? "Internal use only" : "Public website unverified"}</strong>${website.url ? `<br>${link(website.url, "Open website")}` : ""}<br><small>${escape(website.note)}${website.observedAt ? ` · Observed ${escape(website.observedAt)}` : ""}</small></p></section>`;
}

export function metricsMarkup(target) {
  const exported = target.distribution;
  return `<details class="metrics"><summary>Metrics &amp; dist export</summary><div class="detail-body"><p><strong>Local export: ${escape(exported.status)}</strong><br>${escape(exported.note)}</p>${exported.latestPath ? `<p><code>${escape(exported.latestPath)}</code><br><small>Local workspace path; this website does not serve the build files. ${escape(exported.classification)}</small></p>` : ""}<dl class="metric-list">${target.metrics.map(metric => `<div><dt>${escape(metric.label)}</dt><dd><strong>${metric.status === "available" ? number(metric.value) : "Unavailable"}</strong> ${metric.status === "available" ? escape(metric.unit) : ""}<br><small>${escape(metric.period.label)}${metric.observedAt ? ` · Observed ${escape(metric.observedAt)}` : ""}</small><br><small>${metric.source.url ? link(metric.source.url, metric.source.label) : escape(metric.source.label)} · ${escape(metric.note)}</small></dd></div>`).join("")}</dl></div></details>`;
}

export function summaryMarkup(rows) {
  const live = rows.filter(row => row.live.status === "verified-live").length;
  const values = [[rows.length, "Destinations in scope"], [live, "Verified public releases"], [rows.filter(row => row.branch.status === "pushed").length, "Verified remote branches"], [rows.filter(row => row.account.dashboard.status === "verified-active").length, "Verified dashboard access"], [rows.filter(row => row.distribution.status === "exported").length, "Targets with source-bound exports"], [rows.filter(row => row.distribution.status === "review-only").length, "Historical artifacts only"], [rows.filter(row => ["blocked", "unavailable"].includes(row.distribution.status)).length, "No verified local export"], [rows.filter(row => row.submission.status === "pending").length, "Submissions awaiting provider"]];
  return `<section class="stats" aria-label="Release totals">${values.map(([value, label]) => `<div class="stat"><strong>${value}</strong><span>${label}</span></div>`).join("")}</section><div class="publication-progress"><label for="publication-progress">Verified publication: ${live} / ${rows.length} destinations (${(100 * live / rows.length).toFixed(1)}%)</label><progress id="publication-progress" value="${live}" max="${rows.length}">${live} / ${rows.length}</progress><small>This measures public-release verification only. Source integration, exported files and account access are separate milestones.</small></div>`;
}
