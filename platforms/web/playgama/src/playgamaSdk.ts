import {playgamaBridgeConfig, type PlaygamaConfig} from "./playgamaConfig";

type Listener = (value: unknown) => void;
type Emitter = {on(name: string, callback: Listener): void; off(name: string, callback: Listener): void};
export type PlaygamaBridge = Readonly<{
  version: string;
  isInitialized: boolean;
  initialize(options: Record<string, unknown>): Promise<void>;
  setGameLoadingProgress(percent: number): void;
  device: Readonly<{type: "mobile" | "tablet" | "desktop" | "tv"}>;
  platform: Emitter & Readonly<{
    id: string; language: string; isAudioEnabled: boolean; isPaused: boolean; isExternalLinksAllowed: boolean;
    sdk: unknown;
    sendMessage(message: "game_ready" | "gameplay_started" | "gameplay_stopped" | "level_completed" | "level_failed", options?: {world?: string}): Promise<unknown>;
  }>;
  player: Readonly<{isAuthorizationSupported: boolean; isAuthorized: boolean; isGuest: boolean;
    id: string | null; name: string | null; authorize(): Promise<unknown>}>;
  storage: Readonly<{get(keys: string[], tryParseJson?: boolean): Promise<unknown>; set(keys: string[], values: string[]): Promise<void>; flush(): Promise<void>}>;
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
  const key = `${guest ? "guest" : "user"}:${encodeURIComponent(id ?? "anonymous")}`;
  return {id, name, guest, key: bridge.platform.id === "qa_tool" ? `qa_tool:${key}` : key};
}

/** QA owns simulated identity through Bridge; native sessions also verify the platform SDK identity. */
export async function verifyPlaygamaIdentity(bridge: PlaygamaBridge, expected: PlaygamaIdentity): Promise<void> {
  if (readPlaygamaIdentity(bridge).key !== expected.key) throw new Error("playgama-account-changed");
  // The official QA adapter exposes player state through Bridge and has no native userService.
  if (bridge.platform.id === "qa_tool") return;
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
    let finished = false;
    const fail = () => { if (!finished) { finished = true; clearTimeout(timeout); reject(new Error("playgama-sdk-unavailable")); } };
    const timeout = window.setTimeout(fail, 20_000);
    const start = () => {
      const bridge = window.bridge;
      if (!bridge || typeof bridge.initialize !== "function" || bridge.isInitialized) { fail(); return; }
      // Preserve the SDK's host/QA detection when loading either the shipped config or its fallback.
      void bridge.initialize({configFilePath: "./playgama-bridge-config.json", ...playgamaBridgeConfig()}).then(() => {
        if (finished) return;
        const version = bridge.version.split(".").map(Number);
        const expectedChannel = bridge.platform.id === config.channel || bridge.platform.id === "qa_tool" ||
          (config.channel === "playgama" && bridge.platform.id === "playgama_sandbox");
        if (!expectedChannel || !bridge.isInitialized || version[0] !== 2 ||
          !version.every(Number.isSafeInteger) || version[1] < 4 || (version[1] === 4 && version[2] < 4) ||
          typeof bridge.platform.sendMessage !== "function" || typeof bridge.platform.on !== "function" ||
          typeof bridge.platform.off !== "function" || !["mobile", "tablet", "desktop", "tv"].includes(bridge.device?.type) || typeof bridge.storage.get !== "function" ||
          typeof bridge.storage.set !== "function" || typeof bridge.storage.flush !== "function" ||
          typeof bridge.advertisement.showInterstitial !== "function" || typeof bridge.advertisement.on !== "function" ||
          typeof bridge.advertisement.off !== "function") { fail(); return; }
        readPlaygamaIdentity(bridge);
        finished = true; clearTimeout(timeout); resolve(bridge);
      }).catch(fail);
    };
    start();
  });
  return initialized;
}
