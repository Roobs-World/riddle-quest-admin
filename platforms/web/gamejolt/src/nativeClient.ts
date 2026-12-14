import {gameJoltBackendConfiguration} from "./gameJoltBackendConfiguration";

export type GameJoltProof = Readonly<{username: string; gameToken: string; recreate: boolean}>;
export type NativeOperation = "open" | "active" | "idle" | "close" | "friends" | "catalog" | "leaderboard" | "syncAwards" | "read" | "write" | "remove" | "deleteAccount";

/** Credentials live only in this account's memory; the server owns all signing and reward decisions. */
export function createGameJoltNativeClient(proof: GameJoltProof, uid: string, isCurrent: () => boolean) {
  const config = gameJoltBackendConfiguration();
  if (!config) throw new Error("gamejolt-unconfigured");
  return async (operation: NativeOperation, options: {key?: "preferences" | "player"; value?: string} = {}) => {
    if (!isCurrent() && operation !== "close") throw new Error("gamejolt-retired");
    const {auth} = await import("../../../../src/platform/firebase/browserClient");
    if (auth.currentUser?.uid !== uid) throw new Error("gamejolt-account-changed");
    const idToken = await auth.currentUser.getIdToken();
    if (!isCurrent() && operation !== "close") throw new Error("gamejolt-retired");
    const response = await fetch(config.nativeUrl, {method: "POST", credentials: "omit", cache: "no-store",
      referrerPolicy: "no-referrer", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username: proof.username, gameToken: proof.gameToken, idToken, operation, ...options}),
      signal: AbortSignal.timeout(115_000), keepalive: operation === "close"});
    if (!response.ok) throw new Error("gamejolt-operation-unavailable");
    const result: unknown = await response.json();
    if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("gamejolt-invalid-response");
    if (!isCurrent() && operation !== "close") throw new Error("gamejolt-retired");
    return result as Record<string, unknown>;
  };
}
export type GameJoltNativeClient = ReturnType<typeof createGameJoltNativeClient>;

export async function resumeGameJoltDeletion(proof: GameJoltProof): Promise<void> {
  const config = gameJoltBackendConfiguration();
  if (!config) throw new Error("gamejolt-unconfigured");
  const response = await fetch(config.nativeUrl, {method: "POST", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
    headers: {"Content-Type": "application/json"}, signal: AbortSignal.timeout(115_000),
    body: JSON.stringify({username: proof.username, gameToken: proof.gameToken, operation: "resumeDeletion"})});
  if (!response.ok) throw new Error("gamejolt-deletion-incomplete");
}

export function startGameJoltSession(native: GameJoltNativeClient) {
  let active = true;
  let playing = false;
  let opened = false;
  let tail = Promise.resolve();
  const update = () => {
    tail = tail.then(async () => {
      if (!active) return;
      if (!opened) {await native("open"); opened = true;}
      await native(document.visibilityState === "visible" && playing ? "active" : "idle");
    }).catch(() => {opened = false;});
  };
  const interval = setInterval(update, 30_000);
  document.addEventListener("visibilitychange", update);
  const pagehide = () => {void tail.then(() => native("close")).catch(() => {}); opened = false;};
  window.addEventListener("pagehide", pagehide);
  update();
  return {
    setPlaying(value: boolean) {playing = value; update();},
    async retire() {
      active = false; clearInterval(interval); document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pagehide", pagehide);
      await tail; if (opened) await native("close").catch(() => {});
    },
  };
}
