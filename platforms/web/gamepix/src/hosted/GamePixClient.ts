import type {GamePixRuntime} from "../sdkTypes";
import {gamePixBackendUrl} from "./config";

export type GamePixClient = Readonly<{uid: string; accountGeneration: number;
  call(operation: string, payload: unknown): Promise<unknown>; assertCurrent(): void; retire(): void}>;
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
export function boundedSdkCall<T>(promise: Promise<T>, milliseconds = 12_000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("gamepix-sdk-timeout")), milliseconds);
    promise.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Native tokens remain only in a request stack; neither bearer nor binding is persisted. */
export async function createGamePixClient(sdk: GamePixRuntime, owner: {subject: string; isCurrent(): boolean;
  onInvalidated(): void}, recreate = false): Promise<GamePixClient> {
  const url = gamePixBackendUrl(); if (!url) throw new Error("gamepix-hosted-unavailable");
  let active = true;
  const controllers = new Set<AbortController>();
  const assertCurrent = () => {if (!active || !owner.isCurrent()) throw new Error("gamepix-session-retired");};
  const retire = () => {active = false; for (const controller of controllers) controller.abort(); controllers.clear(); stopAuth();};
  let stopAuth = () => {};
  stopAuth = sdk.events.on("authChanged", auth => {
    if (!auth.success || auth.code !== 200 || auth.user?.id !== owner.subject) {retire(); owner.onInvalidated();}
  });
  const post = async (operation: string, payload: unknown, account?: {generation: number; binding: string}): Promise<unknown> => {
    for (let attempt = 0; attempt < 2; attempt++) {
      assertCurrent();
      const auth = await boundedSdkCall(sdk.user.getUser());
      assertCurrent();
      if (!auth.success || auth.code !== 200 || auth.user?.id !== owner.subject || typeof auth.token !== "string" ||
        !auth.token || auth.token.length > 16_384) {retire(); owner.onInvalidated(); throw new Error("gamepix-authentication-required");}
      const controller = new AbortController(); controllers.add(controller);
      const timer = setTimeout(() => controller.abort(), 25_000);
      try {
        const response = await fetch(url, {method: "POST", credentials: "omit", cache: "no-store", redirect: "error",
          referrerPolicy: "no-referrer", headers: {"Content-Type": "application/json", Authorization: `Bearer ${auth.token}`},
          body: JSON.stringify({operation, payload, ...account}), signal: controller.signal});
        assertCurrent();
        if (response.status === 401 && attempt === 0) continue;
        const raw = await response.text(); assertCurrent();
        if (raw.length > 2_000_000) throw new Error("gamepix-response-too-large");
        const result: unknown = JSON.parse(raw);
        if (response.ok && record(result) && result.ok === true && "result" in result) return result.result;
        const error = record(result) && typeof result.error === "string" ? result.error : "gamepix-request-failed";
        if (response.status === 401 || error === "gamepix-account-changed" || error === "gamepix-identity-unavailable") {
          retire(); owner.onInvalidated();
        }
        throw Object.assign(new Error(error), {code: record(result) ? result.code : undefined,
          matchmaking: record(result) ? result.matchmaking : undefined});
      } finally {clearTimeout(timer); controllers.delete(controller);}
    }
    throw new Error("gamepix-authentication-required");
  };
  try {
    const result = await post("bootstrap", {recreate}); assertCurrent();
    if (!record(result) || Object.keys(result).length !== 3 || typeof result.uid !== "string" ||
      !/^gamepix_[a-f0-9]{40}$/u.test(result.uid) || !Number.isSafeInteger(result.accountGeneration) ||
      (result.accountGeneration as number) < 1 || (result.accountGeneration as number) > 1_000_000 ||
      typeof result.binding !== "string" || !/^[a-f0-9]{64}$/u.test(result.binding)) throw new Error("gamepix-invalid-account");
    const account = {generation: result.accountGeneration as number, binding: result.binding};
    return {uid: result.uid, accountGeneration: account.generation, assertCurrent, retire,
      call: (operation, payload) => post(operation, payload, account)};
  } catch (error) {retire(); throw error;}
}

/** Deletion recovery is explicitly chosen and cannot create or activate an account. */
export async function resumeGamePixDeletion(sdk: GamePixRuntime, owner: {subject: string; isCurrent(): boolean}): Promise<void> {
  const url = gamePixBackendUrl(); if (!url) throw new Error("gamepix-hosted-unavailable");
  const controller = new AbortController();
  let active = true;
  const assertCurrent = () => {if (!active || !owner.isCurrent()) throw new Error("gamepix-session-retired");};
  const stop = sdk.events.on("authChanged", auth => {
    if (!auth.success || auth.code !== 200 || auth.user?.id !== owner.subject) {active = false; controller.abort();}
  });
  const timer = setTimeout(() => controller.abort(), 60_000);
  try {
    assertCurrent();
    const auth = await boundedSdkCall(sdk.user.getUser()); assertCurrent();
    if (!auth.success || auth.code !== 200 || auth.user?.id !== owner.subject || typeof auth.token !== "string" ||
      !auth.token || auth.token.length > 16_384) throw new Error("gamepix-authentication-required");
    const response = await fetch(url, {method: "POST", credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
      headers: {"Content-Type": "application/json", Authorization: `Bearer ${auth.token}`},
      body: JSON.stringify({operation: "account.resumeDeletion", payload: {}}), signal: controller.signal});
    assertCurrent();
    const raw = await response.text(); assertCurrent();
    if (raw.length > 8192) throw new Error("gamepix-response-too-large");
    const result: unknown = JSON.parse(raw);
    if (!response.ok || !record(result) || result.ok !== true || !record(result.result) || result.result.deleted !== true) {
      throw new Error("gamepix-deletion-incomplete");
    }
  } finally {active = false; clearTimeout(timer); controller.abort(); stop();}
}
