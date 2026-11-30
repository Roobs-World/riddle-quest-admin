import {readFile, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
const directory = fileURLToPath(new URL("../../../docs/common/releases/", import.meta.url));
const data = JSON.parse(await readFile(`${directory}deployment-progress.json`, "utf8"));
const distribution = JSON.parse(await readFile(`${directory}distribution-artifacts.json`, "utf8"));
const sourceUrl = "https://github.com/Roobs-World/riddle-quest-admin/blob/release-progress/docs/common/releases/distribution-artifacts.json";
for (const target of data.targets) {
  const exported = distribution.targets.find(row => row.target === target.id);
  if (!exported) throw new Error(`Missing distribution target ${target.id}`);
  const latest = exported.exports.find(row => row.path === exported.latest);
  target.distribution = {status: exported.status, note: exported.note, latestPath: exported.latest,
    classification: latest?.classification ?? null, exportCount: exported.exports.length, sourceUrl};
  target.metrics = target.metrics.filter(row => !["archiveBytes", "runtimeBytes", "runtimeFileCount"].includes(row.id));
  if (!latest) continue;
  for (const [id, label, unit] of [["archiveBytes", "Exported package bytes", "bytes"], ["runtimeBytes", "Exported unpacked bytes", "bytes"], ["runtimeFileCount", "Exported runtime/package files", "files"]]) {
    if (latest[id] === null) continue;
    target.metrics.push({id, label, status: "available", value: latest[id], unit,
      period: {label: `Exact exported artifact ${latest.sourceCommit.slice(0, 12)}`, start: null, end: null},
      source: {label: "Hash-verified distribution inventory", url: sourceUrl}, observedAt: latest.exportedAt,
      note: `${latest.classification}; this does not establish a public release.`});
  }
}
const next = `${JSON.stringify(data, null, 2)}\n`;
if (process.argv.includes("--check")) {
  if (next !== await readFile(`${directory}deployment-progress.json`, "utf8")) throw new Error("Tracker distribution fields are stale");
} else await writeFile(`${directory}deployment-progress.json`, next);
console.log(`Tracker distribution fields match ${distribution.targets.length} destinations.`);
