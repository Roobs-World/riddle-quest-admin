import type {DiscordSDK} from "@discord/embedded-app-sdk";
import {discordConfiguration} from "./configuration";
type Credentials = {customToken: string; appCheckToken: string; appCheckExpiresInMs: number; uid: string; accountGeneration: number; accessToken: string; discordUserId: string};
export class DiscordDeletedAccount extends Error {}
let authenticationTail = Promise.resolve(); let owner: symbol | undefined;
const serialize = <T>(operation: () => Promise<T>): Promise<T> => {const pending = authenticationTail.then(operation); authenticationTail = pending.then(() => {}, () => {}); return pending;};
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("discord-invalid-response"); return value as Record<string, unknown>;
};
async function post(operation: string, input: unknown, signal: AbortSignal): Promise<Record<string, unknown>> {
  const config = discordConfiguration(); if (!config) throw new Error("discord-not-configured");
  const response = await fetch(`https://${config.accountHost}/${operation}`, {method: "POST", headers: {"Content-Type": "application/json"},
    body: JSON.stringify(input), credentials: "omit", cache: "no-store", signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)])});
  const raw = await response.text(); if (raw.length > 100_000) throw new Error("discord-response-limit"); const result = object(JSON.parse(raw));
  if (response.status === 409 && result.error === "account-deleted") throw new DiscordDeletedAccount();
  if (!response.ok) throw new Error("discord-authorization-unavailable"); return result;
}
export async function authenticateDiscord(sdk: DiscordSDK, lifetime: {signal: AbortSignal; isCurrent(): boolean; onInvalidated(): void}, recreate = false) {
  const assertCurrent = () => {if (lifetime.signal.aborted || !lifetime.isCurrent()) throw new Error("discord-session-retired");};
  let mayRecreate = recreate;
  const exchange = async (): Promise<Credentials> => {
    assertCurrent(); const nonce = await post("beginDiscordAuthorization", {instanceId: sdk.instanceId}, lifetime.signal); assertCurrent();
    if (typeof nonce.requestId !== "string" || !/^[A-Za-z0-9_-]{43}$/u.test(nonce.requestId) || typeof nonce.challenge !== "string" || !/^[A-Za-z0-9_-]{43}$/u.test(nonce.challenge)) throw new Error("discord-invalid-challenge");
    const {code} = await sdk.commands.authorize({client_id: sdk.clientId, response_type: "code", scope: ["identify", "rpc.activities.write", "guilds.members.read"], prompt: "none",
      state: nonce.requestId, code_challenge: nonce.challenge, code_challenge_method: "S256"}); assertCurrent();
    const allowRecreate = mayRecreate; mayRecreate = false;
    const value = await post("exchangeDiscordIdentity", {requestId: nonce.requestId, code, recreate: allowRecreate}, lifetime.signal); assertCurrent();
    for (const field of ["customToken", "appCheckToken", "accessToken"] as const) if (typeof value[field] !== "string" || value[field].length < 10 || value[field].length > 40_000) throw new Error("discord-invalid-credentials");
    if (typeof value.uid !== "string" || !/^discord_[a-f0-9]{40}$/u.test(value.uid) || !Number.isSafeInteger(value.accountGeneration) ||
      (value.accountGeneration as number) < 1 || value.appCheckExpiresInMs !== 3_600_000 || typeof value.discordUserId !== "string" || !/^[0-9]{17,20}$/u.test(value.discordUserId)) throw new Error("discord-invalid-credentials");
    const credentials = value as Credentials;
    const native = await sdk.commands.authenticate({access_token: credentials.accessToken}); assertCurrent();
    if (native.user.id !== credentials.discordUserId) throw new Error("discord-account-changed");
    return credentials;
  };
  const initial = await exchange(); assertCurrent();
  const [{auth}, {signInWithCustomToken, signOut}, {initializeDiscordAppCheck}] = await Promise.all([
    import("../../../../src/platform/firebase/browserClient"), import("firebase/auth"), import("./DiscordAppCheck"),
  ]);
  let active = true; const token = Symbol("discord-owner"); let stopAppCheck = () => {};
  const current = () => active && lifetime.isCurrent() && !lifetime.signal.aborted;
  const retire = () => {
    if (!active) return; active = false; stopAppCheck(); lifetime.signal.removeEventListener("abort", retire);
    void serialize(async () => {if (owner === token) {owner = undefined; if (auth.currentUser?.uid === initial.uid) await signOut(auth);}}).catch(() => {});
  };
  lifetime.signal.addEventListener("abort", retire, {once: true});
  try {
    await serialize(async () => {
      assertCurrent(); let first: Credentials | undefined = initial; let pending: Promise<Credentials> | undefined;
      stopAppCheck = await initializeDiscordAppCheck(async () => {
        if (!current()) throw new Error("discord-session-retired");
        let next = first; first = undefined;
        if (!next) {const work = pending ??= exchange(); try {next = await work;} finally {if (pending === work) pending = undefined;}}
        if (!current() || next.uid !== initial.uid || next.accountGeneration !== initial.accountGeneration) {retire(); lifetime.onInvalidated(); throw new Error("discord-account-changed");}
        return {token: next.appCheckToken, expireTimeMillis: Date.now() + next.appCheckExpiresInMs};
      });
      assertCurrent(); owner = token; const signed = await signInWithCustomToken(auth, initial.customToken);
      if (!current() || signed.user.uid !== initial.uid) {if (auth.currentUser?.uid === signed.user.uid) await signOut(auth); throw new Error("discord-account-changed");}
    });
    assertCurrent(); return {uid: initial.uid, discordUserId: initial.discordUserId, accountGeneration: initial.accountGeneration, retire};
  } catch (error) {retire(); throw error;}
}
