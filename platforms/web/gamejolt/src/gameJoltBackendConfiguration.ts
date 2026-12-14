const isGameJoltGameId = (value: string | undefined): value is string => typeof value === "string" && /^[1-9][0-9]{0,11}$/u.test(value);
import {firebaseEnvironment} from "../../../../src/platform/firebase/browserEnvironment";

/** Public deployment configuration only. Provider credentials remain server-side. */
export function gameJoltBackendConfiguration(): {exchangeUrl: string; nativeUrl: string; gameId: string} | null {
  const env = firebaseEnvironment;
  if (!env.gameJoltBackendUrl || !isGameJoltGameId(env.gameJoltGameId) ||
    !env.apiKey || !env.appId || !env.projectId || !env.authDomain || env.platformTarget !== "gamejolt") return null;
  try {
    const base = new URL(env.gameJoltBackendUrl);
    if (base.protocol !== "https:" || base.username || base.password || base.port || base.search || base.hash ||
      !base.hostname.endsWith(`-${env.projectId}.cloudfunctions.net`) || !/^\/?$/u.test(base.pathname)) return null;
    return {nativeUrl: new URL("gameJoltNative", `${base.origin}/`).href, exchangeUrl: new URL("exchangeGameJoltIdentity", `${base.origin}/`).href, gameId: env.gameJoltGameId};
  } catch { return null; }
}
