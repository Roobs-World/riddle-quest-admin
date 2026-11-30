import type {CrazyGamesApi} from "./crazyGamesSdk";
import {crazyGamesBackendConfiguration} from "./crazyGamesBackendConfiguration";

type Credentials = Readonly<{customToken: string; appCheckToken: string; appCheckExpiresInMs: number;
  uid: string; accountGeneration: number}>;
let authenticationTail = Promise.resolve();
let authenticatedOwner: symbol | undefined;
function serializeAuthentication<T>(operation: () => Promise<T>): Promise<T> {
  const pending = authenticationTail.then(operation);
  authenticationTail = pending.then(() => undefined, () => undefined);
  return pending;
}

function parseCredentials(value: unknown): Credentials {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("crazygames-invalid-identity-response");
  const data = value as Record<string, unknown>;
  const keys = ["customToken", "appCheckToken", "appCheckExpiresInMs", "uid", "accountGeneration"];
  if (Object.keys(data).length !== keys.length || keys.some(key => !(key in data)) ||
    typeof data.customToken !== "string" || data.customToken.length < 20 || data.customToken.length > 40_000 ||
    typeof data.appCheckToken !== "string" || data.appCheckToken.length < 20 || data.appCheckToken.length > 40_000 ||
    data.appCheckExpiresInMs !== 3_600_000 || typeof data.uid !== "string" || !/^crazygames_[a-f0-9]{40}$/u.test(data.uid) ||
    !Number.isSafeInteger(data.accountGeneration) || (data.accountGeneration as number) < 1) {
    throw new Error("crazygames-invalid-identity-response");
  }
  return data as Credentials;
}

/** Fresh native token → server verification → custom App Check → in-memory Firebase account. */
export async function authenticateCrazyGames(api: CrazyGamesApi, lifetime: {
  signal: AbortSignal; isCurrent: () => boolean; onInvalidated: () => void;
}): Promise<{uid: string; accountGeneration: number; retire: () => void}> {
  const config = crazyGamesBackendConfiguration();
  if (!config || !api.user.isUserAccountAvailable || api.game.isOfflineMode || !api.user.getUserToken) {
    throw new Error("crazygames-online-unavailable");
  }
  const assertCurrent = () => {
    if (lifetime.signal.aborted || !lifetime.isCurrent()) throw new Error("crazygames-authentication-retired");
  };
  const exchange = async (): Promise<Credentials> => {
    assertCurrent();
    const userToken = await api.user.getUserToken!({signingKeyType: "IN_GAME_AUTH"});
    assertCurrent();
    if (typeof userToken !== "string" || userToken.length < 20 || userToken.length > 40_000) throw new Error("crazygames-user-token-unavailable");
    const request = new AbortController();
    const abort = () => request.abort();
    lifetime.signal.addEventListener("abort", abort, {once: true});
    const timeout = setTimeout(abort, 20_000);
    try {
      const response = await fetch(config.exchangeUrl, {method: "POST", credentials: "omit", cache: "no-store",
        headers: {"Content-Type": "application/json"}, body: JSON.stringify({userToken}), signal: request.signal});
      assertCurrent();
      if (!response.ok) throw new Error("crazygames-identity-exchange-failed");
      const credentials = parseCredentials(await response.json());
      assertCurrent();
      return credentials;
    } finally { clearTimeout(timeout); lifetime.signal.removeEventListener("abort", abort); }
  };
  const initial = await exchange();
  assertCurrent();
  const [{auth}, {signInWithCustomToken, signOut}, {initializeCrazyGamesAppCheck}] = await Promise.all([
    import("../../../../src/platform/firebase/browserClient"), import("firebase/auth"), import("./CrazyGamesFirebaseAppCheck"),
  ]);
  assertCurrent();
  let active = true;
  const authenticationOwner = Symbol("crazygames-authentication-owner");
  let stopAppCheck = () => {};
  const stillCurrent = () => active && !lifetime.signal.aborted && lifetime.isCurrent();
  const retire = () => {
    if (!active) return;
    active = false;
    stopAppCheck();
    lifetime.signal.removeEventListener("abort", retire);
    void serializeAuthentication(async () => {
      if (authenticatedOwner === authenticationOwner) {
        authenticatedOwner = undefined;
        if (auth.currentUser?.uid === initial.uid) await signOut(auth);
      }
    }).catch(() => {});
  };
  lifetime.signal.addEventListener("abort", retire, {once: true});
  let first: Credentials | undefined = initial;
  let refresh: Promise<Credentials> | undefined;
  try {
    await serializeAuthentication(async () => {
      assertCurrent();
      stopAppCheck = await initializeCrazyGamesAppCheck(async () => {
        if (!stillCurrent()) throw new Error("crazygames-app-check-retired");
        let credentials = first;
        first = undefined;
        if (!credentials) {
          const pending = refresh ??= exchange();
          try { credentials = await pending; } finally { if (refresh === pending) refresh = undefined; }
        }
        if (!stillCurrent()) throw new Error("crazygames-app-check-retired");
        if (credentials.uid !== initial.uid || credentials.accountGeneration !== initial.accountGeneration) {
          retire(); lifetime.onInvalidated();
          throw new Error("crazygames-account-generation-changed");
        }
        return {token: credentials.appCheckToken, expireTimeMillis: Date.now() + credentials.appCheckExpiresInMs};
      });
      assertCurrent();
      authenticatedOwner = authenticationOwner;
      const result = await signInWithCustomToken(auth, initial.customToken);
      if (!stillCurrent() || result.user.uid !== initial.uid) {
        if (auth.currentUser?.uid === result.user.uid) await signOut(auth);
        throw new Error("crazygames-authentication-retired");
      }
    });
    assertCurrent();
    return {uid: initial.uid, accountGeneration: initial.accountGeneration, retire};
  } catch (error) { retire(); throw error; }
}
