import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import path from "node:path";
import gameIdPolicy from "../shared/auth/gameId.policy.json" with {type: "json"};

const gameIdPattern = new RegExp(gameIdPolicy.pattern, "u");

const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const configFile = new URL("../leaderboard.config.json", import.meta.url);

export async function checkCrazyGamesLeaderboard() {
  const config = JSON.parse(await readFile(configFile, "utf8"));
  if (typeof config.enabled !== "boolean" || config.metric !== "total-wins" || config.scoreLabel !== "POINTS" ||
    config.scoreSorting !== "DESC" || config.isIncremental !== false || config.minValue !== 1 ||
    config.maxValue !== 1_000_000_000 || !Number.isInteger(config.cooldownSeconds) ||
    config.cooldownSeconds < 10 || config.cooldownSeconds > 3600) {
    throw new Error("CrazyGames leaderboard must use the documented absolute win-total contract");
  }
  if (!config.enabled) {
    if (config.clientEncryptionKey !== null || config.gameId !== null || config.activationEvidence !== null) {
      throw new Error("Disabled CrazyGames leaderboard must not contain partial activation credentials");
    }
    return {enabled: false, reason: "Awaiting CrazyGames leaderboard invitation and portal configuration"};
  }
  if (typeof config.gameId !== "string" || !gameIdPattern.test(config.gameId) ||
    typeof config.clientEncryptionKey !== "string" || !/^[A-Za-z0-9+/]{43}=$/u.test(config.clientEncryptionKey) ||
    Buffer.from(config.clientEncryptionKey, "base64").byteLength !== 32 ||
    typeof config.activationEvidence !== "string" ||
    !/^docs\/crazygames\/evidence\/[A-Za-z0-9_-]+\.json$/u.test(config.activationEvidence)) {
    throw new Error("CrazyGames leaderboard requires real game ID, 32-byte client key and provider activation evidence");
  }
  const evidence = JSON.parse(await readFile(path.join(repository, config.activationEvidence), "utf8"));
  const keySha256 = createHash("sha256").update(Buffer.from(config.clientEncryptionKey, "base64")).digest("hex");
  if (evidence.status !== "provider-enabled" || !Number.isFinite(Date.parse(evidence.verifiedAt)) ||
    evidence.gameId !== config.gameId || evidence.clientEncryptionKeySha256 !== keySha256 ||
    ["metric", "scoreLabel", "scoreSorting", "isIncremental", "minValue", "maxValue", "cooldownSeconds"]
      .some(field => evidence[field] !== config[field])) {
    throw new Error("CrazyGames leaderboard activation evidence does not match the configured game and score contract");
  }
  return {enabled: true, gameId: config.gameId, metric: config.metric, keySha256,
    activationEvidence: config.activationEvidence};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await checkCrazyGamesLeaderboard();
  console.log(`CrazyGames leaderboard configuration: ${result.enabled ? "provider-enabled" : "disabled (invitation required)"}`);
}
