import {assertPlaygamaReleaseConfig, playgamaBridgeConfig, type PlaygamaConfig} from "./playgamaConfig";

export const PLAYGAMA_BRIDGE_URL = "https://bridge.playgama.com/v2/stable/playgama-bridge.js";
type Listener = (value: unknown) => void;
type Emitter = {on(name: string, callback: Listener): void; off(name: string, callback: Listener): void};
export type PlaygamaBridge = Readonly<{
  version: string;
  isInitialized: boolean;
  initialize(options: Record<string, unknown>): Promise<void>;
  setGameLoadingProgress(percent: number): void;
  platform: Emitter & Readonly<{
    id: string; language: string; isAudioEnabled: boolean; isPaused: boolean; isExternalLinksAllowed: boolean;
    sdk: unknown;
    sendMessage(message: "game_ready" | "gameplay_started" | "gameplay_stopped" | "level_completed" | "level_failed", options?: {world?: string}): Promise<unknown>;
  }>;
  player: Readonly<{isAuthorizationSupported: boolean; isAuthorized: boolean; isGuest: boolean;
    id: string | null; name: string | null; authorize(): Promise<unknown>}>;
  storage: Readonly<{get(key: string, tryParseJson?: boolean): Promise<unknown>; set(key: string, value: string): Promise<void>; flush(): Promise<void>}>;
  advertisement: Emitter & Readonly<{isInterstitialSupported: boolean; interstitialState: string; showInterstitial(): void}>;
  EVENT_NAME: Readonly<{PAUSE_STATE_CHANGED: string; AUDIO_STATE_CHANGED: string; INTERSTITIAL_STATE_CHANGED: string}>;
}>;
declare global { interface Window { bridge?: PlaygamaBridge; } }
export type PlaygamaIdentity = Readonly<{id: string | null; name: string | null; guest: boolean; key: string}>;
export function readPlaygamaIdentity(bridge: PlaygamaBridge): PlaygamaIdentity {
  const {id, name, isGuest: guest, isAuthorized} = bridge.player;
  if (typeof guest !== "boolean" || typeof isAuthorized !== "boolean" || (!guest && (!isAuthorized || !id)) ||
    (id !== null && (typeof id !== "string" || !id || id.length > 256)) ||
    (name !== null && (typeof name !== "string" || name.length > 256))) throw new Error("playgama-identity-invalid");
  return {id, name, guest, key: `${guest ? "guest" : "user"}:${encodeURIComponent(id ?? "anonymous")}`};
}

/** Native identity read through the documented platform.sdk escape hatch; no auth token is read. */
export async function verifyPlaygamaIdentity(bridge: PlaygamaBridge, expected: PlaygamaIdentity): Promise<void> {
  if (readPlaygamaIdentity(bridge).key !== expected.key) throw new Error("playgama-account-changed");
  const sdk = bridge.platform.sdk as {userService?: {getUser?: () => Promise<unknown>}} | null;
  if (typeof sdk?.userService?.getUser !== "function") {
    if (expected.guest && !bridge.player.isAuthorizationSupported) return;
    throw new Error("playgama-native-identity-unavailable");
  }
  const result = await sdk.userService.getUser();
  if (!result || typeof result !== "object") throw new Error("playgama-native-identity-invalid");
  const user = result as {isAuthorized?: unknown; id?: unknown};
  if (typeof user.isAuthorized !== "boolean" || user.isAuthorized === expected.guest ||
    ((!expected.guest || user.id) && expected.id !== null && user.id !== expected.id)) throw new Error("playgama-account-changed");
}

let initialized: Promise<PlaygamaBridge> | undefined;
export function initializePlaygama(config: PlaygamaConfig): Promise<PlaygamaBridge> {
  if (initialized) return initialized;
  initialized = new Promise((resolve, reject) => {
    assertPlaygamaReleaseConfig(config);
    if (window.top === window.self || !config.gameOrigins.includes(window.location.origin)) {
      throw new Error("playgama-approved-host-required");
    }
    let finished = false;
    const fail = () => { if (!finished) { finished = true; clearTimeout(timeout); reject(new Error("playgama-sdk-unavailable")); } };
    const timeout = window.setTimeout(fail, 20_000);
    const start = () => {
      const bridge = window.bridge;
      if (!bridge || typeof bridge.initialize !== "function" || bridge.isInitialized) { fail(); return; }
      // The same forced adapter is also supplied as the SDK's fallback when its local config cannot load.
      void bridge.initialize({configFilePath: "./playgama-bridge-config.json", ...playgamaBridgeConfig(config)}).then(() => {
        if (finished) return;
        const version = bridge.version.split(".").map(Number);
        if (bridge.platform.id !== config.channel || !bridge.isInitialized || version[0] !== 2 ||
          !version.every(Number.isSafeInteger) || version[1] < 4 || (version[1] === 4 && version[2] < 4) ||
          typeof bridge.platform.sendMessage !== "function" || typeof bridge.platform.on !== "function" ||
          typeof bridge.platform.off !== "function" || typeof bridge.storage.get !== "function" ||
          typeof bridge.storage.set !== "function" || typeof bridge.storage.flush !== "function" ||
          typeof bridge.advertisement.showInterstitial !== "function" || typeof bridge.advertisement.on !== "function" ||
          typeof bridge.advertisement.off !== "function") { fail(); return; }
        readPlaygamaIdentity(bridge);
        finished = true; clearTimeout(timeout); resolve(bridge);
      }).catch(fail);
    };
    if (window.bridge) start();
    else {
      const script = document.createElement("script");
      script.src = PLAYGAMA_BRIDGE_URL; script.async = true;
      script.addEventListener("load", start, {once: true}); script.addEventListener("error", fail, {once: true});
      document.head.append(script);
    }
  });
  return initialized;
}
