import {discordRequestTimeout} from "./deadline";
import {discordApplicationId, snowflake} from "../auth/config";

/** Fixed API authority: no caller-controlled host, redirects, credential logging or open proxy. */
export async function discordApi(path: string, authorization: string, options: {
  method?: "GET" | "POST" | "DELETE"; body?: URLSearchParams;
} = {}): Promise<unknown> {
  const app = discordApplicationId();
  const [pathname, query = ""] = path.split("?");
  const allowed = pathname === "/oauth2/token" || pathname === "/oauth2/@me" || pathname === "/users/@me" ||
    new RegExp(`^/applications/${app}/activity-instances/[A-Za-z0-9_-]{1,200}$`, "u").test(pathname) ||
    pathname === `/applications/${app}/entitlements` || pathname === `/applications/${app}/skus` ||
    new RegExp(`^/applications/${app}/entitlements/[0-9]{17,20}(?:/consume)?$`, "u").test(pathname);
  if (!allowed || path.length > 1000 || authorization.length > 5000 || /[\r\n]/u.test(authorization)) throw new Error("discord-invalid-request");
  const params = new URLSearchParams(query);
  for (const [key, value] of params) {
    if (!(["user_id", "sku_ids", "after", "before"].includes(key) && value.split(",").every(snowflake)) &&
        !(key === "limit" && /^(?:[1-9][0-9]?|100)$/u.test(value)) &&
        !( ["exclude_ended", "exclude_deleted"].includes(key) && ["true", "false"].includes(value))) throw new Error("discord-invalid-query");
  }
  const response = await fetch(`https://discord.com/api/v10${path}`, {
    method: options.method ?? "GET", redirect: "error", signal: AbortSignal.timeout(discordRequestTimeout()),
    headers: {...(authorization ? {Authorization: authorization} : {}), Accept: "application/json", ...(options.body ? {"Content-Type": "application/x-www-form-urlencoded"} : {})},
    ...(options.body ? {body: options.body} : {}),
  });
  if (!response.ok) { await response.body?.cancel(); throw new Error(response.status === 429 ? "discord-rate-limited" : "discord-request-failed"); }
  if (response.status === 204) { await response.body?.cancel(); return null; }
  if (!response.headers.get("content-type")?.includes("application/json")) { await response.body?.cancel(); throw new Error("discord-invalid-response"); }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("discord-invalid-response");
  const chunks: Uint8Array[] = []; let size = 0;
  try {
    while (true) {
      const chunk = await reader.read(); if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 512_000) throw new Error("discord-response-limit");
      chunks.push(chunk.value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}
export function discordObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("discord-invalid-response");
  return value as Record<string, unknown>;
}
