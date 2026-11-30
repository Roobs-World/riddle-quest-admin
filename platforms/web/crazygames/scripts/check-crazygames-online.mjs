import {fileURLToPath} from "node:url";
import path from "node:path";
import {createHash} from "node:crypto";
import {loadEnv} from "vite";
import gameIdPolicy from "../shared/auth/gameId.policy.json" with {type: "json"};

const gameIdPattern = new RegExp(gameIdPolicy.pattern, "u");

const targetRoot = fileURLToPath(new URL("../", import.meta.url));

/** Release admission is separate from engineering compilation with an unconfigured account. */
export function checkCrazyGamesOnline({portalBootstrap = false} = {}) {
  const values = {...loadEnv("crazygames", targetRoot, "VITE_"), ...process.env};
  const required = [...(portalBootstrap ? [] : ["VITE_CRAZYGAMES_GAME_ID"]), "VITE_CRAZYGAMES_BACKEND_URL", "VITE_FIREBASE_API_KEY",
    "VITE_FIREBASE_APP_ID", "VITE_FIREBASE_AUTH_DOMAIN", "VITE_FIREBASE_PROJECT_ID",
    "VITE_FIREBASE_MESSAGING_SENDER_ID", "VITE_FIREBASE_FUNCTIONS_REGION"];
  const missing = required.filter(key => typeof values[key] !== "string" || !values[key].trim());
  if (missing.length) throw new Error(`CrazyGames online release configuration is incomplete: ${missing.join(", ")}`);
  const gameId = values.VITE_CRAZYGAMES_GAME_ID === "" ? null : values.VITE_CRAZYGAMES_GAME_ID ?? null;
  const projectId = values.VITE_FIREBASE_PROJECT_ID.trim();
  const region = values.VITE_FIREBASE_FUNCTIONS_REGION.trim();
  if ((portalBootstrap ? gameId !== null : typeof gameId !== "string" || !gameIdPattern.test(gameId)) || !/^[a-z][a-z0-9-]{4,61}[a-z0-9]$/u.test(projectId) ||
    !/^[a-z]+(?:-[a-z]+)+[0-9]+$/u.test(region) || values.VITE_RACE_TO_10_ENABLED !== "1") {
    throw new Error("CrazyGames requires the real portal game ID, Firebase project/region and enabled race build");
  }
  const backend = new URL(values.VITE_CRAZYGAMES_BACKEND_URL.trim());
  if (backend.protocol !== "https:" || backend.username || backend.password || backend.search || backend.hash ||
    backend.hostname !== `${region}-${projectId}.cloudfunctions.net` || !["", "/"].includes(backend.pathname)) {
    throw new Error("CrazyGames identity exchange must use the configured project's exact HTTPS Functions base URL");
  }
  if (!/^1:[0-9]+:web:[a-f0-9]+$/u.test(values.VITE_FIREBASE_APP_ID) ||
    !/^[0-9]+$/u.test(values.VITE_FIREBASE_MESSAGING_SENDER_ID) ||
    values.VITE_FIREBASE_AUTH_DOMAIN !== `${projectId}.firebaseapp.com`) {
    throw new Error("CrazyGames public Firebase configuration is inconsistent");
  }
  const publicConfiguration = Object.fromEntries(Object.entries(values)
    .filter(([key]) => key.startsWith("VITE_")).sort(([a], [b]) => a.localeCompare(b)));
  const publicConfigurationSha256 = createHash("sha256").update(JSON.stringify(publicConfiguration)).digest("hex");
  return {gameId, portalBootstrap, publicConfigurationSha256, projectId, functionsRegion: region, identityExchange: `${backend.origin}/exchangeCrazyGamesIdentity`,
    authority: "verified CrazyGames identity; server-owned game, economy, multiplayer and purchase fulfillment"};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  checkCrazyGamesOnline();
  console.log("CrazyGames online release configuration passed; provider-hosted verification remains separate");
}
