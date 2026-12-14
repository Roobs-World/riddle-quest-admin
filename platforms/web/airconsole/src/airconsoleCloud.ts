import type {AirConsoleApi} from "./airconsoleApi";
import {record} from "./airconsoleApi";

const saveKey = "riddle-quest-progress-v1";
const byteLimit = 900_000;
const timeoutMilliseconds = 15_000;
// SDK callbacks carry only a UID. Abandoned requests cannot be correlated with a replacement transport.
const ambiguousOwners = new WeakMap<AirConsoleApi, Set<string>>();
type PendingOperation = {
  kind: "load" | "save";
  resolve: (value: string) => void;
  reject: (error: Error) => void;
  timer: number;
  value?: string;
};

/** A UID stays fixed for this transport; an ambiguous request requires a new screen/API instance. */
export function createAirConsoleCloud(api: AirConsoleApi, uid: string, owns: () => boolean, onFatal: () => void) {
  let loaded = false;
  let cached = "";
  let retired = false;
  let reportedFatal = false;
  let pending: PendingOperation | null = null;
  const blockedOwners = ambiguousOwners.get(api) ?? new Set<string>();
  ambiguousOwners.set(api, blockedOwners);

  const withinLimit = (value: string): boolean =>
    new TextEncoder().encode(JSON.stringify({[saveKey]: value})).length <= byteLimit;

  const retire = (reason: string, fatal: boolean): void => {
    retired = true;
    const operation = pending;
    pending = null;
    if (operation) {
      blockedOwners.add(uid);
      window.clearTimeout(operation.timer);
      operation.reject(new Error(reason));
    }
    if (fatal && !reportedFatal) {
      reportedFatal = true;
      onFatal();
    }
  };

  const available = (): boolean => {
    if (retired || !owns()) return false;
    if (!uid || uid.length > 256 || blockedOwners.has(uid)) {
      retire("airconsole-cloud-reload-required", true);
      return false;
    }
    return true;
  };

  const request = (kind: "load" | "save", value?: string): Promise<string> => new Promise((resolve, reject) => {
    if (!available() || pending || (kind === "save" && !loaded)) {
      reject(new Error("airconsole-cloud-unavailable"));
      return;
    }
    const timer = window.setTimeout(() => retire("airconsole-cloud-timeout", true), timeoutMilliseconds);
    pending = {kind, resolve, reject, timer, value};
    try {
      if (kind === "load") api.requestPersistentData([uid]);
      else api.storePersistentData(saveKey, value, uid);
    } catch {
      // A throwing send does not establish that the platform received no request.
      retire("airconsole-cloud-send-failed", true);
    }
  });

  const complete = (value: string): void => {
    const operation = pending;
    if (!operation) return;
    pending = null;
    window.clearTimeout(operation.timer);
    cached = value;
    loaded = true;
    operation.resolve(value);
  };

  return {
    async load(): Promise<string> {
      if (!available()) throw new Error("airconsole-cloud-unavailable");
      return loaded ? cached : request("load");
    },
    async save(value: string): Promise<void> {
      if (typeof value !== "string" || !withinLimit(value)) throw new Error("airconsole-save-too-large");
      await request("save", value);
    },
    loaded(data: unknown): void {
      if (retired || pending?.kind !== "load") return;
      if (!owns()) {retire("airconsole-cloud-owner-changed", false); return;}
      if (!record(data)) {retire("airconsole-cloud-invalid-response", true); return;}
      // A response from a former owner may arrive after switching controllers; it is not an empty save.
      if (!Object.prototype.hasOwnProperty.call(data, uid)) return;
      const entry = data[uid];
      if (!record(entry)) {retire("airconsole-cloud-invalid-response", true); return;}
      const value = Object.prototype.hasOwnProperty.call(entry, saveKey) ? entry[saveKey] : "";
      if (typeof value !== "string" || !withinLimit(value)) {
        retire("airconsole-cloud-invalid-save", true);
        return;
      }
      // The shared save parser owns schema migration and explicit reset recovery for string payloads.
      complete(value);
    },
    stored(owner: string): void {
      if (retired || owner !== uid || pending?.kind !== "save") return;
      if (!owns()) {retire("airconsole-cloud-owner-changed", false); return;}
      complete(pending.value!);
    },
    dispose(): void {retire("airconsole-cloud-disposed", false);},
  };
}
