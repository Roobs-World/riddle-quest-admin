import {defineSecret} from "firebase-functions/params";

export const webUidSecret = defineSecret("WEB_UID_SECRET");
export const WEB_APP_CHECK_TTL_MS = 3_600_000;
export const WEB_MAX_GENERATION = 1_000_000;
export function requireWebSecret(): string {
  const secret = webUidSecret.value();
  if (Buffer.byteLength(secret, "utf8") < 32 || Buffer.byteLength(secret, "utf8") > 1024) throw new Error("web-not-configured");
  return secret;
}
export function webAuthConfig() {
  const clientId = process.env.WEB_GOOGLE_CLIENT_ID ?? "";
  const firebaseAppId = process.env.WEB_FIREBASE_APP_ID ?? "";
  if (!/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/u.test(clientId) ||
      !/^1:[0-9]+:web:[a-f0-9]+$/iu.test(firebaseAppId)) throw new Error("web-not-configured");
  const values = (process.env.WEB_GAME_ORIGINS ?? "").split(",").map(value => value.trim());
  if (!values.length || values.length > 10) throw new Error("web-not-configured");
  const origins = new Set(values.map(value => {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
        url.search || url.hash || url.origin !== value) throw new Error("web-not-configured");
    return url.origin;
  }));
  return {clientId, firebaseAppId, origins};
}
