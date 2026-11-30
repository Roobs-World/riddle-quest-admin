import document from "../../config.public.json";
export function gamePixBackendUrl(): string | null {
  if (document.gameId !== "1DE8SQ" || typeof document.gatewayUrl !== "string") return null;
  const url = new URL(document.gatewayUrl);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
    url.hostname === "localhost" || /^127\.|^10\.|^192\.168\./u.test(url.hostname) ||
    !url.pathname.endsWith("/gamePixGateway")) throw new Error("gamepix-backend-configuration-invalid");
  return url.href;
}
