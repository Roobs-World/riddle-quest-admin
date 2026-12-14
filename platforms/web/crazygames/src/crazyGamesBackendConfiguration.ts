import {isCrazyGamesGameId} from "../shared/auth/gameId";
import {firebaseEnvironment} from "../../../../src/platform/firebase/browserEnvironment";

/** Public deployment configuration only. Provider credentials remain server-side. */
export function crazyGamesBackendConfiguration(): {exchangeUrl: string; gameId: string} | null {
  const env = firebaseEnvironment;
  if (!env.crazyGamesBackendUrl || !isCrazyGamesGameId(env.crazyGamesGameId) ||
    !env.apiKey || !env.appId || !env.projectId || !env.authDomain || env.platformTarget !== "crazygames") return null;
  try {
    const base = new URL(env.crazyGamesBackendUrl);
    if (base.protocol !== "https:" || base.username || base.password || base.port || base.search || base.hash ||
      !base.hostname.endsWith(`-${env.projectId}.cloudfunctions.net`) || !/^\/?$/u.test(base.pathname)) return null;
    return {exchangeUrl: new URL("exchangeCrazyGamesIdentity", `${base.origin}/`).href, gameId: env.crazyGamesGameId};
  } catch { return null; }
}
