import path from "node:path";
import {validateRedditContractFixtureDirectory} from "../validate-reddit-contract-fixtures.mjs";
import {verifyRedditPromotion} from "../verify-reddit-promotion.mjs";
import {readTransportRecords} from "./transport-journal.mjs";
import {requiredDeploymentContracts} from "./deployment-contracts.mjs";

/** Publication remains separate from private upload and requires actual hosted acceptance. */
export async function assertPublicAcceptance({config, receipts, archiveSha256, sourceCommit}) {
  const capabilities = requiredDeploymentContracts(config);
  await validateRedditContractFixtureDirectory(path.join(receipts, "contracts"), capabilities);
  const {evidence} = await verifyRedditPromotion({evidencePath: path.join(receipts, "hosted-evidence.json"),
    receiptPath: path.join(receipts, "gated-artifact.json"), receiptsDirectory: receipts, capabilities});
  if (evidence.artifact.sha256 !== archiveSha256 || evidence.artifact.sourceCommit !== sourceCommit) throw new Error("Public acceptance belongs to another candidate");
  const prior = readTransportRecords(receipts).get(evidence.artifact.version)?.verified;
  if (!prior || prior.action !== "upload" || prior.archiveSha256 !== archiveSha256 || prior.sourceCommit !== sourceCommit) throw new Error("Public acceptance requires the exact verified private candidate");
  return {privateVersion: prior.version, requiredContracts: capabilities.requiredTypes, notApplicable: capabilities.notApplicable};
}
