import assert from "node:assert/strict";
import test from "node:test";
import {mkdtemp, mkdir, rm, writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
import {assertPublicAcceptance} from "./release/public-acceptance.mjs";
import {requiredDeploymentContracts} from "./release/deployment-contracts.mjs";
import {createRedditContractFixture} from "./reddit-contract-fixture.mjs";
import {validateRedditContractFixtureDirectory} from "./validate-reddit-contract-fixtures.mjs";
import {REDDIT_HOSTED_EVIDENCE_REQUIREMENTS as required, validateRedditHostedEvidence} from "./reddit-hosted-evidence.mjs";
import {createRedditArtifactRecord, createRedditHandoff, redditArtifactSha256, writePrivateRedditJson} from "./reddit-release-artifact.mjs";
import {writeTransportRecord} from "./release/transport-journal.mjs";

const config = {permissions: {payments: false, realtime: true}};
const when = "2026-11-29T03:00:00.000Z";
const validEvidence = (hash, commit) => ({schemaVersion: 1,
  artifact: {sha256: hash, sourceCommit: commit, version: "0.0.1.24", receipt: "evidence/artifact.json"},
  deployment: {project: "riddle-quest-ec2b2", verifiedAt: when, receipt: "evidence/deployment.json", functions: [...required.FUNCTIONS], rules: [...required.RULES]},
  clients: required.CLIENTS.map(client => ({client, physical: client !== "web", status: "pass", testedAt: when,
    roles: [...required.ROLES], journeys: required.JOURNEYS.filter(journey => journey !== "payments"), evidence: [`evidence/${client}.json`]})),
  approvals: required.APPROVALS.filter(approval => approval !== "payments").map(approval => ({approval, status: "approved", reviewedAt: when, evidence: `evidence/${approval}.json`})),
  notApplicable: {payments: "disabled-by-devvit-manifest"},
});

test("active manifest capabilities determine required contracts without disabling auth or realtime", () => {
  assert.deepEqual(requiredDeploymentContracts(config).requiredTypes, ["auth", "post-entry", "realtime"]);
  assert.deepEqual(requiredDeploymentContracts({permissions: {payments: true, notifications: true}}).requiredTypes, ["auth", "post-entry", "payment", "refund", "notification"]);
  assert.throws(() => requiredDeploymentContracts({permissions: {}}), /explicit payments/u);
  const evidence = validEvidence("a".repeat(64), "b".repeat(40));
  assert.doesNotThrow(() => validateRedditHostedEvidence(evidence, {payments: false}));
  assert.throws(() => validateRedditHostedEvidence(evidence), /client/u);
  delete evidence.notApplicable;
  assert.throws(() => validateRedditHostedEvidence(evidence, {payments: false}), /disabled-payment/u);
});

test("public publication requires enabled contracts, full hosted acceptance, and exact verified private proof", async context => {
  const receipts = await mkdtemp(path.join(tmpdir(), "reddit-public-acceptance-"));
  context.after(() => rm(receipts, {recursive: true, force: true}));
  const sourceCommit = "b".repeat(40);
  const contents = Buffer.from("reviewed candidate fixture");
  const archiveSha256 = redditArtifactSha256(contents);
  const request = {config, receipts, archiveSha256, sourceCommit};
  await assert.rejects(assertPublicAcceptance(request), /fixtures-missing/u);
  const contracts = path.join(receipts, "contracts");
  await mkdir(contracts);
  for (const [index, type] of ["auth", "post-entry", "realtime"].entries()) {
    await writeFile(path.join(contracts, `${type}.json`), JSON.stringify(createRedditContractFixture({type, capturedAt: when,
      sourceSha256: String(index + 1).repeat(64), payload: {kind: type}})));
  }
  await assert.rejects(validateRedditContractFixtureDirectory(contracts), /payment|refund|notification/u);
  await assert.doesNotReject(validateRedditContractFixtureDirectory(contracts, requiredDeploymentContracts(config)));
  await assert.rejects(assertPublicAcceptance(request), /ENOENT/u);
  await createRedditHandoff(receipts, archiveSha256, contents);
  await writePrivateRedditJson(path.join(receipts, "gated-artifact.json"), createRedditArtifactRecord({archivePath: path.join(receipts, "candidate.zip"),
    archiveBytes: contents.length, archiveEntries: 1, archiveSha256, sourceCommit, sourceDirty: false}));
  const evidence = validEvidence(archiveSha256, sourceCommit);
  await writeFile(path.join(receipts, "hosted-evidence.json"), JSON.stringify(evidence));
  await assert.rejects(assertPublicAcceptance(request), /exact verified private/u);
  const record = {schemaVersion: 1, provider: "reddit", action: "upload", version: evidence.artifact.version, archiveSha256, sourceCommit};
  writeTransportRecord(path.join(receipts, `transport-attempt-${record.version}.json`), record);
  await assert.rejects(assertPublicAcceptance(request), /exact verified private/u);
  writeTransportRecord(path.join(receipts, `transport-verified-${record.version}.json`), {...record, status: "accepted"});
  assert.equal((await assertPublicAcceptance(request)).privateVersion, record.version);
  evidence.approvals.find(row => row.approval === "fetch").status = "pending";
  await writeFile(path.join(receipts, "hosted-evidence.json"), JSON.stringify(evidence));
  await assert.rejects(assertPublicAcceptance(request), /approval:fetch/u);
});
