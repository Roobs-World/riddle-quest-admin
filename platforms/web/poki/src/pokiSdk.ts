export type PokiUser = Readonly<{username: string; avatarUrl: string}>;
export type PokiSdk = Readonly<{
  init(): Promise<void>;
  gameLoadingFinished(): void;
  gameplayStart(): void;
  gameplayStop(): void;
  commercialBreak(onStart: () => void): Promise<void>;
  rewardedBreak(onStart: () => void): Promise<boolean>;
  measure?(category: string, what: string, action: string): void;
  getUser?(): Promise<PokiUser | null>;
  login?(): Promise<void>;
  shareableURL?(parameters: Record<string, string>): Promise<string>;
  getURLParam?(name: string): string | null;
  movePill?(topPercent: number, topPx: number): void;
}>;
declare global { interface Window { PokiSDK?: PokiSdk; } }
let initialization: Promise<PokiSdk | null> | undefined;
/** Poki requires the game to remain playable when the SDK is blocked or initialization rejects. */
export function initializePoki(): Promise<PokiSdk | null> {
  if (initialization) return initialization;
  initialization = (async () => {
    const sdk = window.PokiSDK;
    if (!sdk || typeof sdk.init !== "function") return null;
    try { await sdk.init(); } catch { return null; }
    return [sdk.gameLoadingFinished, sdk.gameplayStart, sdk.gameplayStop].every(value => typeof value === "function") ? sdk : null;
  })();
  return initialization;
}
export function validPokiUser(value: unknown): PokiUser | null {
  if (!value || typeof value !== "object") return null;
  const user = value as Partial<PokiUser>;
  if (typeof user.username !== "string" || !user.username || user.username.length > 100) return null;
  let avatarUrl = "";
  try {
    const url = new URL(typeof user.avatarUrl === "string" ? user.avatarUrl : "");
    if (url.protocol === "https:" && !url.username && !url.password &&
      (url.hostname === "poki-cdn.com" || url.hostname.endsWith(".poki-cdn.com"))) avatarUrl = url.href;
  } catch { /* A missing or unsupported avatar does not prevent play. */ }
  return {username: user.username, avatarUrl};
}
