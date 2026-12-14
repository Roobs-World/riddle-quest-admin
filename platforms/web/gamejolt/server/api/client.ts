import {createHash} from "node:crypto";
import {AsyncLocalStorage} from "node:async_hooks";
import {gameJoltConfiguredGameId, gameJoltPrivateKey} from "../auth/config";

const paths = ["users/auth/", "users/", "friends/", "sessions/open/", "sessions/ping/", "sessions/close/",
  "sessions/check/", "data-store/", "data-store/set/", "data-store/remove/", "scores/", "scores/add/",
  "scores/tables/", "scores/get-rank/", "trophies/", "trophies/add-achieved/", "time/"] as const;
type Path = typeof paths[number];
const deadlines = new AsyncLocalStorage<number>();
export class GameJoltDeadlineError extends Error {
  constructor() {super("gamejolt-request-deadline");}
}
export function withGameJoltRequestDeadline<T>(operation: () => Promise<T>, milliseconds = 90_000): Promise<T> {
  return deadlines.run(Date.now() + milliseconds, operation);
}
export function assertGameJoltRequestTime(): void {
  const deadline = deadlines.getStore();
  if (!deadline || deadline - Date.now() < 11_000) throw new GameJoltDeadlineError();
}
export class GameJoltRejected extends Error {
  constructor(readonly missingKey = false) {super("gamejolt-request-rejected");}
}

/** Official API 1.2 scalar POST signing: exact URL, sorted raw key/value pairs, private key. */
export async function gameJoltRequest(path: Path, fields: Readonly<Record<string, string>> = {}): Promise<Record<string, unknown>> {
  assertGameJoltRequestTime();
  if (!paths.includes(path)) throw new Error("gamejolt-endpoint-unavailable");
  const privateKey = gameJoltPrivateKey.value();
  if (!privateKey || privateKey.length > 1024) throw new Error("gamejolt-not-configured");
  const url = `https://api.gamejolt.com/api/game/v1_2/${path}?game_id=${gameJoltConfiguredGameId()}&format=json`;
  const entries = Object.entries(fields).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  if (entries.some(([key, value]) => !/^[a-z_]+$/u.test(key) || typeof value !== "string" || value.length > 100_000)) {
    throw new Error("invalid-gamejolt-fields");
  }
  const signature = createHash("sha1").update(url + entries.map(([key, value]) => key + value).join("") + privateKey).digest("hex");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(`${url}&signature=${signature}`, {method: "POST", redirect: "error", signal: controller.signal,
      headers: {"Content-Type": "application/x-www-form-urlencoded", Accept: "application/json"}, body: new URLSearchParams(entries)});
    if (!response.ok || !response.body) throw new Error("gamejolt-unavailable");
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 262_144) {await reader.cancel(); throw new Error("gamejolt-response-too-large");}
      chunks.push(chunk.value);
    }
    const result: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!result || typeof result !== "object" || !("response" in result) || !result.response ||
        typeof result.response !== "object" || Array.isArray(result.response)) throw new Error("invalid-gamejolt-response");
    const body = result.response as Record<string, unknown>;
    if (body.success !== true && body.success !== "true") throw new GameJoltRejected(
      path === "data-store/" && body.message === "No item with that key could be found." ||
      path === "data-store/remove/" && typeof fields.key === "string" && body.message === `There is no item with the key passed in: ${fields.key}`);
    return body;
  } finally {clearTimeout(timer);}
}
