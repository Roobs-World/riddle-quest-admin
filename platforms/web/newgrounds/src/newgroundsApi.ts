import type {NewgroundsConfig} from "./newgroundsConfig";

export const NEWGROUNDS_GATEWAY = "https://www.newgrounds.io/gateway_v3.php";
export const MAX_SAVE_BYTES = 1_000_000;
export type NewgroundsUser = Readonly<{id: number; name: string}>;
export type NewgroundsSession = Readonly<{id: string; user: NewgroundsUser | null; passportUrl: string | null}>;
type Component = "App.startSession" | "App.checkSession" | "App.endSession" | "Gateway.ping" |
  "CloudSave.loadSlot" | "CloudSave.setData" | "Medal.getList" | "Medal.unlock" |
  "ScoreBoard.getBoards" | "ScoreBoard.postScore";
export class NewgroundsApiError extends Error {
  readonly code: number;
  constructor(code: number) { super(`newgrounds-api-error-${code}`); this.code = code; }
}
const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("newgrounds-invalid-response");
  return value as Record<string, unknown>;
};
const positiveInt = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;
const fail = (value: unknown): never => {
  const error = record(value);
  throw new NewgroundsApiError(typeof error.code === "number" ? error.code : 0);
};
function parseSession(value: unknown): NewgroundsSession {
  const session = record(value);
  if (session.expired === true) throw new NewgroundsApiError(104);
  if (typeof session.id !== "string" || !session.id || session.id.length > 1024) throw new Error("newgrounds-invalid-session");
  let user: NewgroundsUser | null = null;
  if (session.user !== null && session.user !== undefined) {
    const candidate = record(session.user);
    if (!positiveInt(candidate.id) || typeof candidate.name !== "string" || !candidate.name || candidate.name.length > 100) throw new Error("newgrounds-invalid-user");
    user = {id: candidate.id, name: candidate.name};
  }
  let passportUrl: string | null = null;
  if (!user && typeof session.passport_url === "string") {
    const url = new URL(session.passport_url);
    if (url.origin !== "https://www.newgrounds.com" || url.username || url.password) throw new Error("newgrounds-invalid-passport");
    passportUrl = url.href;
  }
  return {id: session.id, user, passportUrl};
}

/** Fixed public gateway; session IDs are kept in memory and never logged or put in save data. */
export function createNewgroundsApi(config: NewgroundsConfig) {
  async function call(component: Component, parameters: Record<string, unknown> = {}, sessionId?: string): Promise<Record<string, unknown>> {
    if (!config.appId) throw new Error("newgrounds-app-id-missing");
    const response = await fetch(NEWGROUNDS_GATEWAY, {
      method: "POST", credentials: "omit", cache: "no-store", redirect: "error", referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(15_000),
      body: new URLSearchParams({request: JSON.stringify({app_id: config.appId, debug: false,
        ...(sessionId ? {session_id: sessionId} : {}), execute: {component, parameters}})}),
    });
    if (!response.ok) throw new Error("newgrounds-network-unavailable");
    const envelope = record(await response.json());
    if (envelope.success !== true) fail(envelope.error);
    if (envelope.app_id !== config.appId) throw new Error("newgrounds-app-mismatch");
    const result = record(envelope.result);
    if (result.component !== component) throw new Error("newgrounds-component-mismatch");
    const data = record(result.data);
    if (data.success !== true) fail(data.error);
    return data;
  }
  const slotId = () => {
    if (config.cloudSave.slotId === null) throw new Error("newgrounds-cloud-slot-missing");
    return config.cloudSave.slotId;
  };
  function parseSlot(data: Record<string, unknown>) {
    const slot = record(data.slot);
    if (slot.id !== slotId() || !Number.isSafeInteger(slot.size) || Number(slot.size) < 0 || Number(slot.size) > MAX_SAVE_BYTES) {
      throw new Error("newgrounds-invalid-save-slot");
    }
    return slot;
  }
  return {
    async startSession() { return parseSession((await call("App.startSession")).session); },
    async checkSession(id: string) { return parseSession((await call("App.checkSession", {}, id)).session); },
    async endSession(id: string) { await call("App.endSession", {}, id); },
    async ping(id: string) { await call("Gateway.ping", {}, id); },
    async loadSave(id: string) {
      const slot = parseSlot(await call("CloudSave.loadSlot", {id: slotId()}, id));
      if (slot.url === null && slot.size === 0) return "";
      if (typeof slot.url !== "string" || !slot.url) throw new Error("newgrounds-invalid-save-url");
      const url = new URL(slot.url);
      if (!config.cloudSave.origins.includes(url.origin) || url.username || url.password) throw new Error("newgrounds-unapproved-save-origin");
      // Only a URL returned by the authenticated slot lookup reaches this download.
      const response = await fetch(url.href, {credentials: "omit", cache: "no-store", redirect: "error",
        referrerPolicy: "no-referrer", signal: AbortSignal.timeout(15_000)});
      if (!response.ok) throw new Error("newgrounds-cloud-load-failed");
      const contentLength = Number(response.headers.get("content-length"));
      if (contentLength > MAX_SAVE_BYTES) throw new Error("newgrounds-save-too-large");
      if (!response.body) throw new Error("newgrounds-cloud-body-missing");
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let length = 0;
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          length += chunk.value.byteLength;
          if (length > MAX_SAVE_BYTES) { await reader.cancel(); throw new Error("newgrounds-save-too-large"); }
          chunks.push(chunk.value);
        }
      } finally { reader.releaseLock(); }
      if (length !== slot.size) throw new Error("newgrounds-cloud-size-mismatch");
      const bytes = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      return new TextDecoder("utf-8", {fatal: true}).decode(bytes);
    },
    async saveData(id: string, data: string) {
      if (new TextEncoder().encode(data).byteLength > MAX_SAVE_BYTES) throw new Error("newgrounds-save-too-large");
      parseSlot(await call("CloudSave.setData", {id: slotId(), data}, id));
    },
    async validateAwards(id: string) {
      const [medals, boards] = await Promise.all([call("Medal.getList", {}, id), call("ScoreBoard.getBoards", {}, id)]);
      const listIds = (value: unknown): Set<number> => {
        if (!Array.isArray(value)) throw new Error("newgrounds-invalid-catalog");
        return new Set(value.map(item => { const row = record(item); if (!positiveInt(row.id)) throw new Error("newgrounds-invalid-catalog-id"); return row.id; }));
      };
      const medalIds = listIds(medals.medals), boardIds = listIds(boards.scoreboards);
      if (Object.values(config.medals).some(value => value !== null && !medalIds.has(value)) ||
        [config.scoreboards.totalWins, config.scoreboards.highestClassicLevel, config.scoreboards.bestDailyStreak]
          .some(value => value !== null && !boardIds.has(value))) throw new Error("newgrounds-project-catalog-mismatch");
    },
    async unlockMedal(sessionId: string, id: number) {
      if (config.apiEncryption !== "disabled-in-project") throw new Error("newgrounds-encryption-unconfigured");
      const result = await call("Medal.unlock", {id}, sessionId);
      if (record(result.medal).id !== id || record(result.medal).unlocked !== true) throw new Error("newgrounds-medal-not-accepted");
    },
    async postScore(sessionId: string, id: number, value: number) {
      if (config.apiEncryption !== "disabled-in-project" || config.scoreboards.mode !== "high-score-descending") throw new Error("newgrounds-scoreboard-unconfigured");
      if (!Number.isSafeInteger(value) || value < 0 || value > 2_147_483_647) throw new Error("newgrounds-score-out-of-range");
      const result = await call("ScoreBoard.postScore", {id, value}, sessionId);
      if (record(result.scoreboard).id !== id) throw new Error("newgrounds-score-not-accepted");
    },
  };
}
export type NewgroundsApi = ReturnType<typeof createNewgroundsApi>;
