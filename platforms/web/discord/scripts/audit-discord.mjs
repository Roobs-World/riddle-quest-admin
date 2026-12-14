import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {inspectWebTargetArtifact} from "../../../../scripts/web/web-target-artifact-inventory.mjs";
import {assertTargetDependency, targetDependencyEvidencePath} from "../../../../scripts/web/build/webTargetDependencies.ts";
const repository = fileURLToPath(new URL("../../../../", import.meta.url));
const hash = value => createHash("sha256").update(value).digest("hex");
export async function auditDiscordArtifact() {
  const rootDirectory = path.join(repository, "platforms/web/discord/build/dist");
  const {root, files, textFiles, totalBytes} = await inspectWebTargetArtifact({rootDirectory, target: "discord"});
  const names = files.map(file => path.relative(root, file).replaceAll("\\", "/")).sort();
  for (const name of names) if (name.startsWith("-") || /(?:^|\/)(?:server|node_modules|src|__tests__|\.env)(?:\/|$)|\.(?:map|ts|tsx|zip)$/iu.test(name)) throw new Error(`Forbidden runtime file: ${name}`);
  const html = await readFile(path.join(root, "index.html"), "utf8");
  if (!html.includes("connect-src 'self'") || !html.includes("script-src 'self'")) throw new Error("Discord proxy/script policy missing");
  for (const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/gu)) if (/^(?:https?:)?\/\//u.test(match[1]) || match[1].startsWith("/")) throw new Error("Nonlocal entry asset");
  const runtime = textFiles.filter(({file}) => !file.endsWith("third-party-licenses.txt")).map(({source}) => source).join("\n");
  for (const marker of ["beginDiscordAuthorization", "exchangeDiscordIdentity", "joinDiscordActivityRace", "discordStorage", "reconcileDiscordEntitlements", "getSkus", "startPurchase", "ACTIVITY_INSTANCE_PARTICIPANTS_UPDATE", "rpc.activities.write", "guilds.members.read", "discord-network-origin-denied"]) if (!runtime.includes(marker)) throw new Error(`Missing native consumer: ${marker}`);
  for (const forbidden of [/connect\.facebook\.net|\bFBInstant\b/u, /cdn\.jest\.com|\bJestSDK\b/u, /youtube\.com\/game_api|\bytgame\b/u, /sdk\.crazygames\.com|gamedistribution\.com\/main/u, /DISCORD_(?:BOT_TOKEN|CLIENT_SECRET|UID_SECRET)|BEGIN PRIVATE KEY/u, /adsbygoogle|googlesyndication|stripe\.com\/v3/u]) if (forbidden.test(runtime)) throw new Error(`Forbidden provider/secret marker: ${forbidden}`);
  const dependencyFile = targetDependencyEvidencePath("discord", root);
  const raw = await readFile(dependencyFile); const evidence = JSON.parse(raw);
  if (evidence.target !== "discord" || path.resolve(evidence.outputDirectory) !== root) throw new Error("Wrong dependency evidence");
  for (const module of evidence.modules) assertTargetDependency("discord", path.resolve(repository, module));
  for (const required of ["main.tsx", "network.ts", "authenticateDiscord.ts", "nativeSession.ts", "DiscordHostedGame.tsx", "storage.ts", "matchmaking.ts", "commerce/commerce.ts"]) if (!evidence.modules.includes(`platforms/web/discord/src/${required}`)) throw new Error(`Native module omitted: ${required}`);
  if (!evidence.packages.includes("@discord/embedded-app-sdk") || !evidence.packages.includes("@firebase/auth")) throw new Error("Native/auth dependency missing");
  if (JSON.stringify(evidence.files.map(file => file.file).sort()) !== JSON.stringify(names)) throw new Error("Artifact inventory changed");
  for (const file of evidence.files) if (hash(await readFile(path.join(root, file.file))) !== file.sha256) throw new Error(`Artifact changed: ${file.file}`);
  return {root, files: evidence.files, totalBytes, sdk: "@discord/embedded-app-sdk@2.5.0", dependencyEvidenceSha256: hash(raw)};
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const report = await auditDiscordArtifact(); console.log(`Discord artifact audit passed: ${report.files.length} files; ${report.totalBytes} bytes; native SDK, Firebase authority and same-origin network boundary present.`);
}
