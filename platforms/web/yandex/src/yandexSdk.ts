export interface YandexPlayer {
  readonly signature?: string;
  getUniqueID(): string;
  isAuthorized(): boolean;
  getData(keys?: string[]): Promise<unknown>;
  setData(data: Record<string, unknown>, flush: boolean): Promise<void>;
}

export interface YandexSdk {
  readonly environment: {app: {id: string}; i18n: {lang: string}};
  readonly features: {LoadingAPI: {ready(): void}; GameplayAPI: {start(): void; stop(): void}};
  readonly EVENTS: {ACCOUNT_SELECTION_DIALOG_OPENED: string; ACCOUNT_SELECTION_DIALOG_CLOSED: string};
  readonly auth: {openAuthDialog(): Promise<void>};
  getPlayer(options: {signed: true}): Promise<YandexPlayer>;
  on(event: string, listener: () => void): void;
  off(event: string, listener: () => void): void;
}

declare global {
  interface Window {YaGames?: {init(options: {signed: true}): Promise<YandexSdk>};}
}

let initialization: Promise<YandexSdk> | undefined;

function loadSdk(): Promise<void> {
  if (window.YaGames) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const finish = (error?: Error) => {
      clearTimeout(timer);
      script.onload = null;
      script.onerror = null;
      if (error) reject(error); else resolve();
    };
    const timer = setTimeout(() => finish(new Error("yandex-sdk-load-timeout")), 15_000);
    script.src = "/sdk.js";
    script.async = true;
    script.onload = () => finish(window.YaGames ? undefined : new Error("yandex-sdk-missing"));
    script.onerror = () => finish(new Error("yandex-sdk-load-failed"));
    document.head.append(script);
  });
}

export async function initializeYandexSdk(expectedAppId: string): Promise<YandexSdk> {
  if (!/^[A-Za-z0-9_-]{1,128}$/u.test(expectedAppId)) throw new Error("yandex-assigned-app-id-required");
  // One SDK lifetime per document. A failed or timed-out initialization requires a reload.
  initialization ??= loadSdk().then(async () => {
    if (!window.YaGames) throw new Error("yandex-sdk-missing");
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        window.YaGames.init({signed: true}),
        new Promise<never>((_, reject) => {timer = setTimeout(() => reject(new Error("yandex-sdk-init-timeout")), 15_000);}),
      ]);
    } finally {clearTimeout(timer);}
  });
  const sdk = await initialization;
  if (sdk.environment?.app?.id !== expectedAppId || typeof sdk.environment?.i18n?.lang !== "string" ||
      !sdk.features?.LoadingAPI?.ready || !sdk.features?.GameplayAPI?.start || !sdk.features?.GameplayAPI?.stop ||
      !sdk.EVENTS?.ACCOUNT_SELECTION_DIALOG_OPENED || !sdk.EVENTS?.ACCOUNT_SELECTION_DIALOG_CLOSED ||
      typeof sdk.on !== "function" || typeof sdk.off !== "function" || typeof sdk.getPlayer !== "function") {
    throw new Error("yandex-sdk-contract-or-app-mismatch");
  }
  return sdk;
}

export function playerIdOf(player: YandexPlayer): string {
  const id = player.getUniqueID();
  if (typeof id !== "string" || !id || id.length > 256 || /[\u0000-\u001f\u007f]/u.test(id)) {
    throw new Error("yandex-player-id-invalid");
  }
  return id;
}

export function signedAssertionOf(player: YandexPlayer): string {
  const assertion = player.signature;
  if (typeof assertion !== "string" || assertion.length > 65_536 ||
      !/^[A-Za-z0-9+/]+={0,2}\.[A-Za-z0-9+/]+={0,2}$/u.test(assertion)) {
    throw new Error("yandex-signed-player-assertion-unavailable");
  }
  // Shape checks are transport validation only. No browser-side identity claim is trusted.
  return assertion;
}
