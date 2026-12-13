import {readFile, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {validateTrackerDetails, detailsMarkup, metricsMarkup, summaryMarkup} from "./tracker/details.mjs";
import {validateAdvertising, advertisingMarkup, advertisingSearch} from "./tracker/advertising.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const directory = path.join(root, "docs/common/releases");
const data = JSON.parse(await readFile(path.join(directory, "deployment-progress.json"), "utf8"));
const registry = JSON.parse(await readFile(path.join(root, "scripts/release/release-targets.json"), "utf8"));
const expected = new Set([...registry, "android", "poki", "discord", "web"]);
const states = {
  branch: ["planned", "existing", "pushed"],
  api: ["integrated", "needs-integration", "needs-review", "not-required-with-source", "partner-gated"],
  account: ["unverified", "available", "required", "owner-action", "pending"],
  build: ["unverified", "not-started", "candidate", "verified"],
  submission: ["unverified", "not-submitted", "pending", "changes-requested", "accepted", "declined"],
  live: ["unverified", "not-live", "reported-live", "verified-live"],
};
const labels = {
  planned: "Planned", existing: "Exists", pushed: "Pushed", integrated: "Source integrated",
  "needs-integration": "Integration needed", "needs-review": "API review needed",
  "not-required-with-source": "No mandatory game SDK", "partner-gated": "Partner access needed",
  unverified: "Unverified", available: "Available", required: "Access required",
  "owner-action": "Owner action", pending: "Pending", "not-started": "Not started",
  candidate: "Candidate", verified: "Verified", "not-submitted": "Not submitted",
  accepted: "Accepted", declined: "Declined", "changes-requested": "Changes requested", "not-live": "Not public", "reported-live": "Reported live",
  "verified-live": "Verified public",
};
const basisLabels = {repository: "Repository planning record", "release-evidence": "Release evidence", "provider-observation": "Provider observation", "user-report": "Owner report"};
const accountVerificationLabels = {
  verified: "Access or verification confirmed",
  "owner-action": "Owner action required",
  "provider-pending": "Awaiting provider",
  "not-required": "Not required for this route",
  unverified: "Not yet verified",
};
const unresolvedAccountStates = new Set(["owner-action", "provider-pending", "unverified"]);
const escape = value => String(value ?? "").replace(/[&<>"']/gu, character => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[character]);
function assertUrl(value, label) {
  if (typeof value !== "string" || new URL(value).protocol !== "https:") throw new Error(`${label} needs an HTTPS URL`);
}
function validateAccountVerification(target) {
  const verification = target.account?.verification;
  if (verification === undefined) return;
  const label = `${target.id}.account.verification`;
  if (!verification || !Object.hasOwn(accountVerificationLabels, verification.status) ||
      ![verification.note, verification.nextAction].every(value => typeof value === "string" && value.trim())) throw new Error(`Invalid ${label}`);
  if (verification.observedAt != null) {
    const value = verification.observedAt;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/u.test(value) ||
        !Number.isFinite(Date.parse(value)) || new Date(`${value.slice(0, 10)}T00:00:00Z`).toISOString().slice(0, 10) !== value.slice(0, 10)) throw new Error(`Invalid ${label}.observedAt`);
  }
  if (verification.url != null) {
    assertUrl(verification.url, `${label}.url`);
    const url = new URL(verification.url);
    if (url.username || url.password) throw new Error(`Credentials are not allowed in ${label}.url`);
  }
  if (verification.status !== "unverified" && (!verification.observedAt || !verification.url)) throw new Error(`Missing observation evidence for ${label}`);
}
const accountVerification = target => target.account.verification ?? {
  status: "unverified", observedAt: null, url: null,
  note: "Account verification has not been recorded. Dashboard access and public release have separate checks.",
  nextAction: "Inspect the existing account and record any outstanding verification requirements before creating another account.",
};
if (data.schemaVersion !== 2 || !Array.isArray(data.targets)) throw new Error("Unsupported tracker schema");
assertUrl(data.canonicalUrl, "canonicalUrl");
const seen = new Set();
for (const target of data.targets) {
  if (!expected.has(target.id) || seen.has(target.id)) throw new Error(`Unexpected or duplicate target: ${target.id}`);
  seen.add(target.id);
  validateTrackerDetails(target);
  validateAdvertising(target);
  validateAccountVerification(target);
  for (const [field, allowed] of Object.entries(states)) {
    if (!allowed.includes(target[field]?.status)) throw new Error(`Invalid ${target.id}.${field}.status`);
    if (field !== "branch" && !target[field].note) throw new Error(`Missing ${target.id}.${field}.note`);
  }
  if (!target.name || !target.branch.name || !target.nextAction || !target.record?.note || !basisLabels[target.record.basis]) throw new Error(`Incomplete record: ${target.id}`);
  if (!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/u.test(target.record.date)) throw new Error(`Missing observation date: ${target.id}`);
  assertUrl(target.portalUrl, `${target.id}.portalUrl`);
  assertUrl(target.api.sourceUrl, `${target.id}.api.sourceUrl`);
  if (!target.evidence?.length) throw new Error(`Missing evidence: ${target.id}`);
  for (const evidence of target.evidence) assertUrl(evidence.url, `${target.id}.evidence`);
  if (target.live.status === "verified-live") {
    assertUrl(target.live.url, `${target.id}.live.url`);
    if (target.build.status !== "verified" || !target.evidence.some(row => ["release-evidence", "provider-observation"].includes(row.kind))) throw new Error(`Public claim lacks release evidence: ${target.id}`);
  }
  if (target.live.url) assertUrl(target.live.url, `${target.id}.live.url`);
  if (target.api.status === "not-required-with-source" && !target.evidence.some(row => row.kind === "official-source")) throw new Error(`No-SDK decision lacks official evidence: ${target.id}`);
}
if (seen.size !== expected.size) throw new Error(`Tracker is missing targets: ${[...expected].filter(id => !seen.has(id)).join(", ")}`);

const rows = [...data.targets].sort((left, right) => left.priority - right.priority || left.name.localeCompare(right.name, "en"));
const isLive = target => target.live.status === "verified-live";
const ownerAction = target => ["required", "owner-action"].includes(target.account.status);
const providerWait = target => target.account.status === "pending" || target.submission.status === "pending";
const apiWork = target => ["needs-integration", "needs-review", "partner-gated"].includes(target.api.status);
const accountCheckNeeded = target => unresolvedAccountStates.has(accountVerification(target).status);
const count = predicate => rows.filter(predicate).length;
const link = (url, label, className = "") => `<a${className ? ` class="${className}"` : ""} href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}<span aria-hidden="true"> ↗</span></a>`;
const tone = status => ["verified-live", "verified", "available", "accepted", "pushed"].includes(status) ? "good" : ["pending", "required", "owner-action", "partner-gated"].includes(status) ? "waiting" : "neutral";
function phase(target, key, title) {
  const value = target[key];
  return `<div class="phase"><dt>${title}</dt><dd class="${tone(value.status)}">${escape(labels[value.status])}</dd></div>`;
}
function accountVerificationMarkup(target) {
  const verification = accountVerification(target);
  const color = verification.status === "verified" ? "good" : ["owner-action", "provider-pending"].includes(verification.status) ? "waiting" : "neutral";
  return `<section class="account-verification" aria-label="Account check"><p><strong>Account check: <span class="${color}">${escape(accountVerificationLabels[verification.status])}</span></strong><br><small>${verification.observedAt ? `Observed ${escape(verification.observedAt)}` : "No observation recorded"}</small></p><p>${escape(verification.note)}</p><p><strong>Next account step:</strong> ${escape(verification.nextAction)}</p>${verification.url ? `<p>${link(verification.url, "Open verification source")}</p>` : ""}</section>`;
}
function card(target) {
  const verification = accountVerification(target);
  const flags = [isLive(target) && "live", ownerAction(target) && "owner", accountCheckNeeded(target) && "account-verification", providerWait(target) && "waiting", apiWork(target) && "api", target.live.status === "unverified" && "unverified", target.account.dashboard.status === "verified-active" && "dashboard", target.distribution.status === "exported" && "exported", target.distribution.status === "review-only" && "historical", ["blocked", "unavailable"].includes(target.distribution.status) && "missing", target.metrics.some(metric => metric.status === "available" && !["archiveBytes", "runtimeBytes", "runtimeFileCount"].includes(metric.id)) && "metrics"].filter(Boolean).join(" ");
  const search = [target.id, target.name, target.branch.name, target.nextAction, verification.note, verification.nextAction, accountVerificationLabels[verification.status], ...(target.advertising ? [advertisingSearch(target)] : []), ...Object.keys(states).map(key => target[key].note ?? "")].join(" ").toLocaleLowerCase("en");
  const status = target.website.status === "withheld" ? "Internal use only" : isLive(target) ? "Verified public" : providerWait(target) ? "Awaiting provider" : ownerAction(target) ? "Account access needed" : apiWork(target) ? "Integration & review" : "Verification needed";
  const statusTone = isLive(target) ? "good" : providerWait(target) || ownerAction(target) ? "waiting" : "neutral";
  return `<article class="target" id="target-${escape(target.id)}" data-flags="${flags}" data-search="${escape(search)}">
  <div class="card-top"><span class="eyebrow">${target.kind === "native" ? "Native app" : "Web destination"}</span><span class="badge ${statusTone}">${status}</span></div>
  <h3>${escape(target.name)}</h3>
  <p class="branch"><span>Branch</span> ${link(target.branch.url, target.branch.name)} <small>${escape(labels[target.branch.status])}</small></p>
  <dl class="phases">${phase(target, "api", "API")}${phase(target, "account", "Account")}${phase(target, "build", "Build")}${phase(target, "submission", "Submission")}${phase(target, "live", "Public release")}</dl>
  <div class="next"><p class="eyebrow">Next action</p><p>${escape(target.nextAction)}</p></div>
  ${accountVerificationMarkup(target)}
  ${detailsMarkup(target)}${target.advertising ? `\n  ${advertisingMarkup(target)}` : ""}
  ${metricsMarkup(target)}
  <details><summary>Details & evidence</summary><div class="detail-body">
    ${["api", "account", "build", "submission", "live"].map(key => `<p><strong>${escape({api: "API", account: "Account", build: "Build", submission: "Submission", live: "Public release"}[key])}.</strong> ${escape(target[key].note)}</p>`).join("")}
    ${target.branch.commit ? `<p><strong>Branch revision.</strong> <code>${escape(target.branch.commit)}</code></p>` : ""}
    <p class="record"><strong>${escape(basisLabels[target.record.basis])} · ${escape(target.record.date)}</strong><br>${escape(target.record.note)}</p>
    <ul class="evidence">${target.evidence.map(item => `<li>${link(item.url, item.label)} <small>${escape(item.date ?? "")}</small></li>`).join("")}<li>${link(target.api.sourceUrl, "Official API / requirements")}</li></ul>
  </div></details>
  <div class="card-links">${target.live.url ? link(target.live.url, "Open game", "game-link") : ""}${link(target.portalUrl, "Platform / developer information")}</div>
</article>`;
}
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="description" content="Evidence-based Riddle Quest deployment progress across web platforms and Android.">
<link rel="canonical" href="${escape(data.canonicalUrl)}">
<title>${escape(data.title)}</title>
<style>
:root{color-scheme:dark;--bg:#0b1020;--panel:#131c30;--surface:#18243b;--line:#30405c;--text:#edf3ff;--muted:#b1bfd6;--accent:#90c5ff;--good:#99e1bb;--waiting:#ffd394;--focus:#ffe6a6}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}a{color:var(--accent);text-underline-offset:.2em}a:hover{color:var(--text)}button,input,select{font:inherit}a:focus-visible,input:focus-visible,select:focus-visible,button:focus-visible,summary:focus-visible{outline:3px solid var(--focus);outline-offset:4px}button{cursor:pointer}.skip{position:absolute;left:1rem;top:-5rem;background:var(--text);color:var(--bg);padding:.5rem 1rem;z-index:10}.skip:focus{top:1rem}.wrap{width:min(1440px,100% - 48px);margin:auto}header{padding:54px 0 30px;border-bottom:1px solid var(--line);background:radial-gradient(ellipse at 80% 0%,#233c61 0,transparent 60%)}.brand{display:flex;align-items:center;gap:12px;margin-bottom:28px}.logo{display:grid;place-items:center;width:44px;height:44px;border:1px solid #80b5ec;border-radius:13px;background:#203756;font-weight:800;color:#d7eaff;letter-spacing:-.1em;padding-right:4px}.brand p{margin:0;font-weight:650}.eyebrow{font-size:.72rem;font-weight:750;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin:0}h1{font-size:clamp(2rem,4.7vw,4rem);line-height:1.08;letter-spacing:-.05em;max-width:800px;margin:0 0 18px}header .intro{max-width:830px;color:var(--muted);font-size:1.05rem;margin:0 0 20px}.updated{display:flex;gap:10px;flex-wrap:wrap;font-size:.8rem;color:var(--muted)}.updated span{border:1px solid var(--line);padding:3px 10px;border-radius:20px}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:28px 0}.stat{background:var(--panel);border:1px solid var(--line);border-radius:15px;padding:20px}.stat strong{display:block;font-size:2rem;line-height:1.1;letter-spacing:-.04em}.stat span{font-size:.85rem;color:var(--muted)}.stat .good{color:var(--good)}.stat .waiting{color:var(--waiting)}.notice{border-left:3px solid var(--accent);padding:6px 16px;margin:26px 0;color:var(--muted);max-width:1050px;font-size:.9rem}.notice p{margin:5px 0}.toolbar{display:grid;grid-template-columns:minmax(200px,1fr) 260px auto;gap:12px;align-items:end;margin:26px 0 16px}.toolbar label{display:grid;gap:6px;font-size:.85rem;font-weight:650}.toolbar input,.toolbar select,.toolbar button{min-height:46px;border:1px solid #526580;border-radius:8px;background:var(--panel);color:var(--text);padding:9px 12px}.toolbar input::placeholder{color:var(--muted)}.toolbar button{padding:9px 18px}.list-top{display:flex;justify-content:space-between;align-items:baseline;gap:16px;flex-wrap:wrap;margin:28px 0 18px}.list-top h2{font-size:1.3rem;letter-spacing:-.02em;margin:0}.list-top p{color:var(--muted);font-size:.85rem;margin:0}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;align-items:start}.target{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:22px;min-width:0}.target:target{outline:2px solid var(--accent);outline-offset:3px}.card-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.badge{font-size:.68rem;line-height:1.4;border:1px solid currentColor;padding:4px 8px;border-radius:20px;font-weight:650}.good{color:var(--good)}.waiting{color:var(--waiting)}.neutral{color:var(--muted)}h3{font-size:1.35rem;letter-spacing:-.03em;line-height:1.25;margin:17px 0 10px;overflow-wrap:anywhere}.branch{font-size:.75rem;display:flex;gap:7px;flex-wrap:wrap;align-items:baseline;margin:0 0 20px;color:var(--muted)}code{font-family:ui-monospace,SFMono-Regular,Consolas,monospace;overflow-wrap:anywhere}.branch code{font-size:.78rem;color:var(--text)}.branch small{border-bottom:1px dotted currentColor;font-size:.7rem}.phases{display:grid;grid-template-columns:1fr 1fr;gap:12px 10px;margin:0;padding:15px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}.phase dt{font-size:.68rem;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}.phase dd{font-size:.8rem;margin:3px 0 0;font-weight:600}.next{padding:17px 0 4px}.next>p:last-child{font-size:.88rem;line-height:1.6;margin:7px 0 12px}details{border-top:1px solid var(--line);font-size:.82rem}summary{padding:14px 0;cursor:pointer;color:var(--accent);font-weight:600}.detail-body{padding:0 0 12px;color:var(--muted)}.detail-body p{margin:8px 0 14px}.detail-body strong{color:var(--text)}.record{padding:12px;background:var(--surface);border-radius:8px}.evidence{padding-left:20px;margin:14px 0}.evidence li{margin:9px 0}.evidence small{display:block;color:var(--muted)}.card-links{display:flex;flex-direction:column;align-items:flex-start;gap:10px;border-top:1px solid var(--line);padding-top:14px;font-size:.8rem}.game-link{display:inline-block;padding:7px 13px;border:1px solid #65a785;border-radius:7px;color:var(--good);text-decoration:none;font-weight:650}.empty{padding:36px;background:var(--panel);border:1px dashed var(--line);border-radius:12px;color:var(--muted)}footer{padding:36px 0 50px;color:var(--muted);font-size:.8rem}footer p{margin:8px 0;max-width:1000px}[hidden]{display:none!important}
@media(min-width:1700px){.wrap{width:min(1600px,100% - 64px)}.grid{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-width:1050px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:640px){.wrap{width:calc(100% - 28px)}header{padding-top:30px}.stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.stat{padding:16px}.toolbar{grid-template-columns:1fr}.grid{grid-template-columns:1fr}.target{padding:20px}.list-top{gap:8px}.notice{padding-left:12px}}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}@media print{:root{color-scheme:light;--bg:#fff;--panel:#fff;--surface:#f4f4f4;--line:#aaa;--text:#111;--muted:#444;--accent:#174f86;--good:#216b44;--waiting:#725000}header{background:none;padding:10px 0}.toolbar{display:none}.grid{grid-template-columns:1fr 1fr}.target{break-inside:avoid}.wrap{width:100%}footer{padding-bottom:0}}

.publication-progress{display:grid;gap:8px;margin:20px 0;color:var(--muted)}.publication-progress progress{width:100%;height:18px;accent-color:var(--good)}.publication-progress small,.verified-links small{font-size:.75rem}.verified-links{font-size:.8rem;border-top:1px solid var(--line);padding:8px 0}.verified-links p{margin:8px 0 14px}.advertising{overflow-wrap:anywhere}.metric-list{margin:0}.metric-list>div{border-top:1px solid var(--line);padding:12px 0}.metric-list dt{font-weight:650;color:var(--text)}.metric-list dd{margin:4px 0 0}.metric-list small{font-size:.72rem}.metric-list strong{font-size:1rem}
.account-verification{border-top:1px solid var(--line);padding:8px 0;font-size:.82rem}.account-verification p{margin:8px 0 12px}.account-verification small{font-size:.75rem;color:var(--muted)}
</style>
</head>
<body>
<a class="skip" href="#destinations">Skip to destinations</a>
<header><div class="wrap"><div class="brand"><span class="logo" aria-hidden="true">RQ</span><p>Riddle Quest <span class="eyebrow">/ Release desk</span></p></div><h1>Every platform.<br>One clear release record.</h1><p class="intro">Track the branch, platform APIs, account access and publication evidence for each destination. The next action stays visible until the release is verified.</p><div class="updated"><span>Updated ${escape(data.updatedAt)} · ${escape(data.timezone)}</span><span>Works offline · no external scripts</span></div></div></header>
<main class="wrap">
${summaryMarkup(rows)}
<aside class="notice" aria-label="Account verification totals"><p><strong>Account checks:</strong> ${count(target => accountVerification(target).status === "verified")} confirmed for the stated scope · ${count(target => accountVerification(target).status === "owner-action")} need owner action · ${count(target => accountVerification(target).status === "provider-pending")} await the provider · ${count(target => accountVerification(target).status === "unverified")} unverified · ${count(target => accountVerification(target).status === "not-required")} not required for the observed route.</p><p>Use “Accounts needing verification” below to revisit every unresolved account check. Account access does not establish identity, payout or partner approval. Publication remains separately tracked.</p></aside>
<aside class="notice"><p>${escape(data.scopeNote)}</p><p>${escape(data.verificationNote)}</p></aside>
<form class="toolbar" id="filters" role="search" hidden><label for="search">Find a destination<input id="search" type="search" placeholder="Search platform, branch or next action" autocomplete="off" aria-controls="target-grid"></label><label for="status">Show<select id="status" aria-controls="target-grid"><option value="all">All destinations</option><option value="live">Verified public</option><option value="account-verification">Accounts needing verification</option><option value="owner">Account access / owner action</option><option value="waiting">Awaiting provider</option><option value="api">API work remaining</option><option value="unverified">Public status unverified</option><option value="dashboard">Verified dashboard access</option><option value="exported">Source-bound dist exports</option><option value="historical">Historical artifacts only</option><option value="missing">No verified dist export</option><option value="metrics">Observed provider metrics</option></select></label><button type="reset">Clear filters</button></form>
<section id="destinations" aria-labelledby="list-title"><div class="list-top"><h2 id="list-title">Deployment queue</h2><p id="result-count" role="status" aria-live="polite" aria-atomic="true">Showing ${rows.length} of ${rows.length} destinations</p></div><div class="grid" id="target-grid">${rows.map(card).join("\n")}</div><p class="empty" id="empty" hidden>No destinations match these filters. Try another name or clear the filters.</p></section>
</main>
<footer class="wrap"><p>${link(data.canonicalUrl, "Canonical progress page on roobsworld.com")} · Downloaded copies are snapshots of the date shown above.</p><p><strong>How to update:</strong> edit <code>docs/common/releases/deployment-progress.json</code>, retain the evidence and observation date, regenerate with <code>node scripts/release/build-deployment-progress.mjs</code>, then sync and publish the portfolio copy.</p><p>${link("https://github.com/Roobs-World/riddle-quest-admin/tree/release-progress/docs/common/releases", "Tracker source and maintenance guide")} · A source integration is separate from hosted API acceptance. Publication progress counts only verified public destinations. Other milestone categories can overlap. Missing metrics remain unavailable, not zero.</p></footer>
<script>
const form=document.getElementById('filters');
const search=document.getElementById('search');
const status=document.getElementById('status');
const cards=Array.from(document.querySelectorAll('.target'));
const result=document.getElementById('result-count');
function filter(){const query=search.value.trim().toLocaleLowerCase('en');let visible=0;for(const card of cards){const matches=(!query||card.dataset.search.includes(query))&&(status.value==='all'||card.dataset.flags.split(' ').includes(status.value));card.hidden=!matches;if(matches)visible++;}result.textContent='Showing '+visible+' of '+cards.length+' destinations';document.getElementById('empty').hidden=visible!==0;}
form.hidden=false;search.addEventListener('input',filter);status.addEventListener('change',filter);form.addEventListener('submit',event=>event.preventDefault());form.addEventListener('reset',()=>{search.value='';status.value='all';filter();});
</script>
</body>
</html>
`;

const output = path.join(directory, "deployment-progress.html");
if (process.argv.includes("--check")) {
  if (await readFile(output, "utf8") !== html) throw new Error("Deployment tracker HTML is stale; regenerate it");
  console.log(`Deployment tracker is current: ${rows.length} destinations; ${count(isLive)} verified public.`);
} else {
  await writeFile(output, html);
  console.log(`Wrote ${path.relative(root, output)} (${rows.length} destinations; ${count(isLive)} verified public).`);
}
