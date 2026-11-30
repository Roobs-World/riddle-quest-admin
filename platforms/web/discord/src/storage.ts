import type {PlatformStorage, PlatformPreferences, PlayerData} from "../../../../src/platform/contracts/capabilities";
import type {AccountDeletionServiceGate} from "../../../../src/accounts/browser/deletion/accountDeletionServiceGate";
import {parsePlayerData} from "../../../../src/accounts/browser/playerState/playerDataValidation";
import {resolveYouTubeLocale} from "../../../../src/content/catalog/bundledContent";
import {encryptedHttpsCallable} from "../../../../src/platform/firebase/encryptedCallable";
import {firebaseFunctions} from "../../../../src/platform/firebase/browserClient";
export function createDiscordStorage(isCurrent: () => boolean) {
  let open = true; const operations = new Set<Promise<unknown>>();
  const assertCurrent = () => {if (!open || !isCurrent()) throw new Error("discord-storage-retired");};
  const call = encryptedHttpsCallable<unknown, {preferences?: unknown; player?: unknown}>(firebaseFunctions, "discordStorage");
  let initial: Promise<{preferences?: unknown; player?: unknown}> | undefined;
  const read = () => {assertCurrent(); return initial ??= call({operation: "read"}).then(value => value.data);};
  const preferences = (value: unknown): PlatformPreferences => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const input = value as Record<string, unknown>; const result: PlatformPreferences = {notificationsEnabled: false};
    if (typeof input.locale === "string") result.locale = resolveYouTubeLocale(input.locale);
    for (const key of ["muted", "reducedMotion", "onboardingComplete", "presenceEnabled"] as const) if (typeof input[key] === "boolean") result[key] = input[key];
    return result;
  };
  const write = async (key: string, value: unknown) => {assertCurrent(); if (!initial) throw new Error("discord-save-before-load"); await initial; assertCurrent(); await call({operation: "write", key, value});};
  const storage: PlatformStorage = {
    async readPreferences() {const value = await read(); assertCurrent(); return preferences(value.preferences);},
    async readPlayerData() {const value = await read(); assertCurrent(); return parsePlayerData(value.player);},
    async writePreferences(value) {await write("preferences", preferences(value));},
    async writePlayerData(value: PlayerData) {const parsed = await parsePlayerData(value); if (!parsed) throw new Error("discord-invalid-save"); await write("player", parsed);},
    async flush() { /* Each server write is already awaited; avoid waiting on the owning gate itself. */ },
    async clear() {initial = undefined;},
  };
  const gate: AccountDeletionServiceGate & {close(): void} = {
    isOpen: () => open && isCurrent(), close: () => {open = false;},
    async run<T>(operation: () => Promise<T>): Promise<T> {
      assertCurrent(); const pending = Promise.resolve().then(() => {assertCurrent(); return operation();}); operations.add(pending);
      try {return await pending;} finally {operations.delete(pending);}
    },
    async runExclusive(operation) {open = false; await Promise.allSettled([...operations]); if (!isCurrent()) throw new Error("discord-owner-retired"); await operation();},
  };
  return {storage, gate};
}
