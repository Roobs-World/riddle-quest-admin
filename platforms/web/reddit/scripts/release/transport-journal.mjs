import {closeSync, fsyncSync, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync} from "node:fs";
import path from "node:path";
import {assertRedditBuildStateMigrated} from "../reddit-release-artifact.mjs";

export function validateReleaseVersion(version, action) {
  const pattern = action === "upload" ? /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.[1-9]\d*$/u : /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/u;
  if (!["upload", "publish", "submit-review"].includes(action) || typeof version !== "string" || version.length > 80 || !pattern.test(version) || !version.split(".").every(part => Number.isSafeInteger(Number(part)))) throw new Error("An explicit unused numeric version is required; publish and submit-review require a stable version");
  return version;
}

export function writeTransportRecord(file, record) {
  const handle = openSync(file, "wx", 0o400);
  try { writeFileSync(handle, `${JSON.stringify(record, null, 2)}\n`); fsyncSync(handle); }
  finally { closeSync(handle); }
}

export function readTransportRecords(directory) {
  const rows = new Map();
  for (const name of readdirSync(directory)) {
    if (!name.startsWith("transport-" ) || !name.endsWith(".json")) continue;
    const match = /^transport-(attempt|outcome|verified|resolution)-([0-9.]+)\.json$/u.exec(name);
    if (!match) throw new Error("Invalid transport journal filename");
    const file = path.join(directory, name);
    const metadata = lstatSync(file);
    if (!metadata.isFile() || metadata.nlink !== 1) throw new Error("Invalid transport journal entry");
    const record = JSON.parse(readFileSync(file, "utf8"));
    if (record.schemaVersion !== 1 || record.provider !== "reddit" || record.version !== match[2] || !/^[0-9a-f]{64}$/u.test(record.archiveSha256 ?? "")) throw new Error("Invalid transport journal record");
    validateReleaseVersion(record.version, record.action);
    const row = rows.get(record.version) ?? {};
    row[match[1]] = record;
    rows.set(record.version, row);
  }
  for (const row of rows.values()) {
    if (!row.attempt || (row.verified && row.verified.status !== "accepted") || (row.verified && row.resolution) ||
      (row.resolution && (row.resolution.status !== "confirmed-absent" || row.outcome?.status !== "ambiguous" ||
        row.resolution.absence?.ownerVerified !== true || row.resolution.absence?.exactLookup !== "not_found" || row.resolution.absence?.appList !== "absent" ||
        row.resolution.absence?.appId !== row.attempt.appId || row.resolution.absence?.version !== row.attempt.version)) ||
      Object.values(row).some(record => record.archiveSha256 !== row.attempt.archiveSha256 || record.action !== row.attempt.action ||
        record.sourceCommit !== row.attempt.sourceCommit || record.manifestSha256 !== row.attempt.manifestSha256 || record.stage !== row.attempt.stage)) throw new Error("Orphaned or inconsistent transport journal");
  }
  return rows;
}

/** Shared with the legacy uploader so another command cannot bypass an uncertain transmission. */
export function assertNoUnresolvedTransport(directory) {
  for (const [version, row] of readTransportRecords(directory)) {
    if (!row.verified && !row.resolution) throw new Error(`Unresolved Reddit transport ${version}; verify that exact version before another transmission`);
  }
}

export function assertNoUnresolvedLegacyPlaytests(directory) {
  const names = readdirSync(directory);
  for (const name of names.filter(name => name.startsWith("upload-"))) {
    if (!/^upload-[0-9a-f]{64}\.json$/u.test(name)) throw new Error("Invalid legacy Reddit upload barrier filename");
    const file = path.join(directory, name);
    const metadata = lstatSync(file);
    if (!metadata.isFile() || metadata.nlink !== 1) throw new Error("Invalid legacy Reddit upload barrier");
    const record = JSON.parse(readFileSync(file, "utf8"));
    if (record.schemaVersion !== 1 || record.provider !== "reddit" || record.archiveSha256 !== name.slice(7, -5) || record.status !== "accepted") throw new Error("Unresolved legacy Reddit upload barrier");
  }
  const rows = new Map();
  for (const name of names.filter(name => /^playtest-(?:attempt|outcome|resolution)-/u.test(name))) {
    const match = /^playtest-(attempt|outcome|resolution)-([0-9.]+)\.json$/u.exec(name);
    if (!match) throw new Error("Invalid legacy Reddit playtest filename");
    const [, kind, version] = match;
    validateReleaseVersion(version, "upload");
    const file = path.join(directory, name);
    const metadata = lstatSync(file);
    if (!metadata.isFile() || metadata.nlink !== 1) throw new Error("Invalid legacy Reddit playtest journal");
    const result = JSON.parse(readFileSync(file, "utf8"));
    if (result.schemaVersion !== 1 || result.provider !== "reddit" || result.intent !== "private-bootstrap" || result.version !== version ||
      (kind === "outcome" && !["accepted", "ambiguous"].includes(result.status)) ||
      (kind === "resolution" && !["accepted", "confirmed-absent"].includes(result.status))) throw new Error("Invalid legacy Reddit playtest record");
    const row = rows.get(version) ?? {};
    row[kind] = result;
    rows.set(version, row);
  }
  for (const [version, row] of rows) {
    if (!row.attempt || (row.outcome?.status === "accepted" && row.resolution)) throw new Error("Orphaned or conflicting legacy Reddit playtest journal");
    if (!["accepted", "confirmed-absent"].includes(row.resolution?.status ?? row.outcome?.status)) throw new Error(`Unresolved legacy Reddit playtest ${version}`);
  }
  return new Set(rows.keys());
}

/** The same lock name as the bootstrap uploader serializes all transmission paths. */
export async function withTransportLock(directory, operation) {
  assertRedditBuildStateMigrated(directory);
  mkdirSync(directory, {recursive: true, mode: 0o700});
  if (!lstatSync(directory).isDirectory()) throw new Error("Invalid receipt directory");
  const lock = path.join(directory, "playtest.lock");
  const handle = openSync(lock, "wx", 0o600);
  try {
    writeFileSync(handle, JSON.stringify({pid: process.pid, startedAt: new Date().toISOString()}));
    fsyncSync(handle);
    return await operation();
  } finally { closeSync(handle); unlinkSync(lock); }
}
