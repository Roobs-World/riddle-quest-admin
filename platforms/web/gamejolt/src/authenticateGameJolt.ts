import type {GameJoltProof} from "./nativeClient";
import {gameJoltBackendConfiguration} from "./gameJoltBackendConfiguration";

type Credentials = Readonly<{customToken: string; appCheckToken: string; appCheckExpiresInMs: number;
  uid: string; accountGeneration: number; username: string}>;
let authenticationTail = Promise.resolve();
let authenticatedOwner: symbol | undefined;
function serializeAuthentication<T>(operation: () => Promise<T>): Promise<T> {
  const pending = authenticationTail.then(operation);
  authenticationTail = pending.then(() => undefined, () => undefined);
  return pending;
}

function parseCredentials(value: unknown): Credentials {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("gamejolt-invalid-identity-response");
  const data = value as Record<string, unknown>;
  const keys = ["customToken", "appCheckToken", "appCheckExpiresInMs", "uid", "accountGeneration", "username"];
  if (Object.keys(data).length !== keys.length || keys.some(key => !(key in data)) ||
    typeof data.customToken !== "string" || data.customToken.length < 20 || data.customToken.length > 40_000 ||
    typeof data.appCheckToken !== "string" || data.appCheckToken.length < 20 || data.appCheckToken.length > 40_000 ||
    data.appCheckExpiresInMs !== 3_600_000 || typeof data.uid !== "string" || !/^gamejolt_[a-f0-9]{40}$/u.test(data.uid) ||
    !Number.isSafeInteger(data.accountGeneration) || (data.accountGeneration as number) < 1) {
    throw new Error("gamejolt-invalid-identity-response");
  }
  return data as Credentials;
}

/** Fresh native token → server verification → custom App Check → in-memory Firebase account. */
export async function authenticateGameJolt(proof: GameJoltProof, lifetime: {
  signal: AbortSignal; isCurrent: () => boolean; onInvalidated: () => void;
}): Promise<{uid: string; accountGeneration: number; username: string; retire: () => void}> {
  const config = gameJoltBackendConfiguration();
  if (!config) {
    throw new Error("gamejolt-online-unavailable");
  }
  const assertCurrent = () => {
    if (lifetime.signal.aborted || !lifetime.isCurrent()) throw new Error("gamejolt-authentication-retired");
  };
  const exchange = async (): Promise<Credentials> => {
    assertCurrent();
    const request = new AbortController();
    const abort = () => request.abort();
    lifetime.signal.addEventListener("abort", abort, {once: true});
    const timeout = setTimeout(abort, 20_000);
    try {
      const response = await fetch(config.exchangeUrl, {method: "POST", credentials: "omit", cache: "no-store",
        headers: {"Content-Type": "application/json"}, body: JSON.stringify(proof), signal: request.signal});
      assertCurrent();
      if (!response.ok) {
        const body: unknown = await response.json();
        throw new Error(response.status === 409 && body && typeof body === "object" && "error" in body && body.error === "deletion-in-progress"
          ? "deletion-in-progress" : response.status === 409 ? "rotated-token-and-recreation-required" : "gamejolt-identity-exchange-failed");
      }
      const credentials = parseCredentials(await response.json());
      assertCurrent();
      return credentials;
    } finally { clearTimeout(timeout); lifetime.signal.removeEventListener("abort", abort); }
  };
  const initial = await exchange();
  proof = {...proof, recreate: false};
  assertCurrent();
  const [{auth}, {signInWithCustomToken, signOut}, {initializeGameJoltAppCheck}] = await Promise.all([
    import("../../../../src/platform/firebase/browserClient"), import("firebase/auth"), import("./GameJoltFirebaseAppCheck"),
  ]);
  assertCurrent();
  let active = true;
  const authenticationOwner = Symbol("gamejolt-authentication-owner");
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
      stopAppCheck = await initializeGameJoltAppCheck(async () => {
        if (!stillCurrent()) throw new Error("gamejolt-app-check-retired");
        let credentials = first;
        first = undefined;
        if (!credentials) {
          const pending = refresh ??= exchange();
          try { credentials = await pending; } finally { if (refresh === pending) refresh = undefined; }
        }
        if (!stillCurrent()) throw new Error("gamejolt-app-check-retired");
        if (credentials.uid !== initial.uid || credentials.accountGeneration !== initial.accountGeneration) {
          retire(); lifetime.onInvalidated();
          throw new Error("gamejolt-account-generation-changed");
        }
        return {token: credentials.appCheckToken, expireTimeMillis: Date.now() + credentials.appCheckExpiresInMs};
      });
      assertCurrent();
      authenticatedOwner = authenticationOwner;
      const result = await signInWithCustomToken(auth, initial.customToken);
      if (!stillCurrent() || result.user.uid !== initial.uid) {
        if (auth.currentUser?.uid === result.user.uid) await signOut(auth);
        throw new Error("gamejolt-authentication-retired");
      }
    });
    assertCurrent();
    return {uid: initial.uid, accountGeneration: initial.accountGeneration, username: initial.username, retire};
  } catch (error) { retire(); throw error; }
}
