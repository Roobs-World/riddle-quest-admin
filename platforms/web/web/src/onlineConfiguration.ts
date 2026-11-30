export function webOnlineConfiguration() {
  const config = __WEB_ONLINE_CONFIG__;
  return config.status === "configured" && location.origin === config.origin ? config : null;
}
export function webEndpoint(name: "beginWebIdentity" | "exchangeWebIdentity" | "renewWebAppCheck"): string {
  const config = webOnlineConfiguration();
  if (!config) throw new Error("web-online-unavailable");
  return `https://us-central1-${config.firebase.projectId}.cloudfunctions.net/${name}`;
}
export async function webIdentityRequest(name: Parameters<typeof webEndpoint>[0], body: unknown, token?: string): Promise<unknown> {
  const response = await fetch(webEndpoint(name), {method: "POST", credentials: "omit", cache: "no-store", redirect: "error",
    headers: {"Content-Type": "application/json", ...(token ? {Authorization: `Bearer ${token}`} : {})},
    body: JSON.stringify(body), signal: AbortSignal.timeout(name === "exchangeWebIdentity" ? 115_000 : 20_000)});
  const raw = await response.text();
  if (raw.length > 131_072) throw new Error("web-response-limit");
  const data: unknown = JSON.parse(raw);
  if (!response.ok) throw new Error(response.status === 409 && data && typeof data === "object" && "error" in data &&
    ["explicit-recreation-required", "deletion-in-progress"].includes(String(data.error)) ? String(data.error) : "web-identity-unavailable");
  return data;
}
