export const CRAZYGAMES_SDK_URL = "https://sdk.crazygames.com/crazygames-sdk-v3.js";

/** Display information only. The SDK owns authentication and save-account selection. */
export type CrazyGamesUser = Readonly<{username: string; profilePictureUrl: string}>;
export type CrazyGamesSettings = Readonly<{muteAudio: boolean; disableChat?: boolean}>;
export type CrazyGamesFriendsPage = Readonly<{
  friends: readonly (CrazyGamesUser & {id: string})[];
  page: number;
  size: number;
  hasMore: boolean;
  total: number;
}>;
export type CrazyGamesApi = Readonly<{
  init(): Promise<void>;
  environment: "local" | "crazygames" | "disabled";
  data: Readonly<{getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void}>;
  user: Readonly<{
    isUserAccountAvailable: boolean;
    systemInfo: Readonly<{locale?: string; applicationType?: "web" | "pwa" | "google_play_store" | "apple_store"}>;
    getUser(): Promise<CrazyGamesUser | null>;
    getUserToken?(options: {signingKeyType: "IN_GAME_AUTH"}): Promise<string>;
    showAuthPrompt(): Promise<CrazyGamesUser>;
    addAuthListener(listener: (user: CrazyGamesUser | null) => void): void;
    removeAuthListener(listener: (user: CrazyGamesUser | null) => void): void;
    listFriends?(options: {page: number; size: number}): Promise<CrazyGamesFriendsPage>;
    submitScore?(input: {score: number; encryptedScore: string}): Promise<void>;
  }>;
  game: Readonly<{
    isOfflineMode?: boolean;
    settings: CrazyGamesSettings;
    addSettingsChangeListener(listener: (settings: CrazyGamesSettings) => void): void;
    removeSettingsChangeListener(listener: (settings: CrazyGamesSettings) => void): void;
    loadingStart(): void;
    loadingStop(): void;
    gameplayStart(): void;
    gameplayStop(): void;
    happytime(): void;
    reportGameCompletedPercentage(value: number): void;
    setGameContext(context: Record<string, string | number>): void;
    clearGameContext(): void;
    isInstantMultiplayer?: boolean;
    inviteParams?: Record<string, string> | null;
    updateRoom?(room: {roomId?: string; isJoinable?: boolean; inviteParams?: Record<string, string>}): void;
    leftRoom?(): void;
    addJoinRoomListener?(listener: (params: Record<string, string>) => void): void;
    removeJoinRoomListener?(listener: (params: Record<string, string>) => void): void;
    inviteLink?(params: Record<string, string>): string;
  }>;
  ad: Readonly<{hasAdblock?(): Promise<boolean>; requestAd(kind: "midgame" | "rewarded", callbacks: {
    adStarted(): void; adFinished(): void; adError(error: unknown): void;
  }): void}>;
  banner?: Readonly<{
    requestResponsiveBanner(containerId: string): Promise<void>;
    clearBanner(containerId: string): void;
  }>;
  store?: import("../shared/commerce/contracts").CrazyGamesStore;
}>;

declare global {
  interface Window { CrazyGames?: {SDK: CrazyGamesApi}; }
}

let initialization: Promise<CrazyGamesApi> | undefined;

/** One official script and initialization per page, including Strict Mode remounts. */
export function initializeCrazyGames(): Promise<CrazyGamesApi> {
  if (initialization) return initialization;
  initialization = new Promise((resolve, reject) => {
    let settled = false;
    const fail = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(new Error("crazygames-sdk-unavailable"));
    };
    const timeout = setTimeout(fail, 20_000);
    const initialize = async () => {
      try {
        const api = window.CrazyGames?.SDK;
        if (!api || typeof api.init !== "function") return fail();
        await api.init();
        if (settled) return;
        if (!["local", "crazygames"].includes(api.environment) ||
          typeof api.data?.getItem !== "function" || typeof api.data?.setItem !== "function" || typeof api.data?.removeItem !== "function" ||
          typeof api.game?.gameplayStart !== "function" || typeof api.game?.gameplayStop !== "function" ||
          typeof api.game?.loadingStart !== "function" || typeof api.game?.loadingStop !== "function" ||
          typeof api.game?.addSettingsChangeListener !== "function" ||
          typeof api.game?.removeSettingsChangeListener !== "function") return fail();
        settled = true;
        clearTimeout(timeout);
        resolve(api);
      } catch { fail(); }
    };
    if (window.CrazyGames?.SDK) void initialize();
    else {
      const script = document.createElement("script");
      script.src = CRAZYGAMES_SDK_URL;
      script.async = true;
      script.addEventListener("load", () => { void initialize(); }, {once: true});
      script.addEventListener("error", fail, {once: true});
      document.head.append(script);
    }
  });
  return initialization;
}

export function crazyGamesAvatar(user: CrazyGamesUser | null): string | undefined {
  if (!user) return undefined;
  try {
    const url = new URL(user.profilePictureUrl);
    return url.protocol === "https:" && url.hostname === "images.crazygames.com" ? url.href : undefined;
  } catch { return undefined; }
}
