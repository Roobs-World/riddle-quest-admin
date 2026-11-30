/** The public SDK URL is the only remote script loaded by this target. */
export const KONGREGATE_SDK_URL = "https://cdn1.kongregate.com/javascripts/kongregate_api.js";

/** Narrow provider contract: credentials and purchase APIs are deliberately absent. */
export type KongregateApi = Readonly<{
  services: Readonly<{
    getUserId(): number;
    getUsername(): string;
    isGuest(): boolean;
    /** Present in the official CDN SDK; rejects its standalone stub. */
    isKongregate(): boolean;
    showRegistrationBox(): void;
    addEventListener(event: "login", listener: () => void): void;
  }>;
  stats: Readonly<{submit(name: string, value: number): void}>;
}>;

type KongregateLoader = Readonly<{
  loadAPI(callback: () => void): void;
  getAPI(): KongregateApi;
}>;

declare global {
  interface Window {
    kongregateAPI?: KongregateLoader;
  }
}

/** Display identity is never an authenticated backend credential. */
export type KongregateIdentity = Readonly<{id: number; username: string; guest: boolean}>;

/** Validates display identity and local-save ownership without reading an auth token. */
export function readKongregateIdentity(api: KongregateApi): KongregateIdentity {
  const id = api.services.getUserId();
  const username = api.services.getUsername();
  const guest = api.services.isGuest();
  if (!Number.isSafeInteger(id) || id < 0 || typeof guest !== "boolean" || guest !== (id === 0) ||
    typeof username !== "string" || username.length === 0 || username.length > 80) {
    throw new Error("kongregate-identity-unavailable");
  }
  return {id, username, guest};
}

const identityListeners = new Set<(identity: KongregateIdentity | null) => void>();
let initialization: Promise<KongregateApi> | undefined;
let loadedApi: KongregateApi | undefined;

/** The SDK has no removeEventListener; one native listener fans out to owned subscribers. */
const publishIdentity = (): void => {
  if (!loadedApi) return;
  let identity: KongregateIdentity | null = null;
  try { identity = readKongregateIdentity(loadedApi); } catch { /* Retire unavailable identities. */ }
  for (const listener of identityListeners) {
    try { listener(identity); } catch { /* One retired view cannot block the current one. */ }
  }
};

/** Returns a removable local subscription without inventing a provider cleanup method. */
export function subscribeKongregateIdentity(listener: (identity: KongregateIdentity | null) => void): () => void {
  identityListeners.add(listener);
  return () => { identityListeners.delete(listener); };
}

/** Loads and initializes the official SDK once per page, including React Strict Mode mounts. */
export function initializeKongregate(): Promise<KongregateApi> {
  if (initialization) return initialization;
  initialization = new Promise((resolve, reject) => {
    let finished = false;
    let started = false;
    const fail = (): void => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      reject(new Error("kongregate-sdk-unavailable"));
    };
    const timeout = setTimeout(fail, 15_000);
    const initialize = (): void => {
      if (finished || started) return;
      started = true;
      try {
        const loader = window.kongregateAPI;
        if (!loader || typeof loader.loadAPI !== "function" || typeof loader.getAPI !== "function") return fail();
        loader.loadAPI(() => {
          if (finished) return;
          try {
            const api = loader.getAPI();
            if (window.self === window.top || typeof api?.services?.isKongregate !== "function" ||
              !api.services.isKongregate() || typeof api.services.addEventListener !== "function" ||
              typeof api.services.showRegistrationBox !== "function" || typeof api.stats?.submit !== "function") return fail();
            readKongregateIdentity(api);
            api.services.addEventListener("login", publishIdentity);
            window.addEventListener("focus", publishIdentity);
            document.addEventListener("visibilitychange", () => {
              if (document.visibilityState === "visible") publishIdentity();
            });
            loadedApi = api;
            finished = true;
            clearTimeout(timeout);
            resolve(api);
          } catch { fail(); }
        });
      } catch { fail(); }
    };
    if (window.kongregateAPI) initialize();
    else {
      const script = document.createElement("script");
      script.src = KONGREGATE_SDK_URL;
      script.async = true;
      script.addEventListener("load", initialize, {once: true});
      script.addEventListener("error", fail, {once: true});
      document.head.append(script);
    }
  });
  return initialization;
}
