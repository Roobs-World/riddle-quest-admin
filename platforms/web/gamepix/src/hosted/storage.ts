import type {PlatformPreferences, PlatformStorage, PlayerData} from "../../../../../src/platform/contracts/capabilities";
import {parsePlayerData} from "../../../../../src/accounts/browser/playerState/playerDataValidation";
import {LocalAccountDeletionGate} from "../../../../../src/accounts/browser/deletion/LocalAccountDeletionGate";
import type {AccountDeletionServiceGate} from "../../../../../src/accounts/browser/deletion/accountDeletionServiceGate";
import {resolveYouTubeLocale} from "../../../../../src/content/catalog/bundledContent";
import type {GamePixClient} from "./GamePixClient";

/** Client preferences and recovery projection only; backend profile/economy remain authoritative. */
export function createGamePixHostedStorage(client: GamePixClient, owner: {
  uid: string; accountGeneration: number; isCurrent: () => boolean;
}): {storage: PlatformStorage; gate: AccountDeletionServiceGate & {isOpen(): boolean; close(): void}} {
  const prefix = `riddle-quest:hosted:${owner.uid}:${owner.accountGeneration}:`;
  const preferenceKey = "preferences";
  const playerKey = "player";
  const epochKey = `${prefix}deletion`;
  const loaded = new Set<string>();
  const assertCurrent = () => { if (!owner.isCurrent()) throw new Error("gamepix-storage-retired"); };
  const read = async (key: "preferences" | "player"): Promise<unknown> => {
    assertCurrent();
    const response = await client.call("storage.read", {key});
    const raw = response && typeof response === "object" && "value" in response ? response.value : null;
    assertCurrent();
    loaded.add(key);
    if (!raw) return null;
    return raw;
  };
  const write = async (key: "preferences" | "player", value: unknown) => {
    assertCurrent();
    if (!loaded.has(key)) throw new Error("gamepix-save-before-load");
    const raw = JSON.stringify(value);
    if (new TextEncoder().encode(raw).byteLength > 48 * 1024) throw new Error("gamepix-hosted-save-limit");
    await client.call("storage.write", {key, value});
  };
  const preferences = (value: unknown): PlatformPreferences => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const input = value as Record<string, unknown>;
    const result: PlatformPreferences = {};
    if (typeof input.locale === "string") result.locale = resolveYouTubeLocale(input.locale);
    for (const field of ["muted", "reducedMotion", "onboardingComplete", "presenceEnabled"] as const) {
      if (typeof input[field] === "boolean") result[field] = input[field];
    }
    if (typeof input.registrationPromptDismissedAt === "number" && Number.isSafeInteger(input.registrationPromptDismissedAt) &&
      input.registrationPromptDismissedAt >= 0) result.registrationPromptDismissedAt = input.registrationPromptDismissedAt;
    return result;
  };
  const storage: PlatformStorage = {
    async readPreferences() { return preferences(await read(preferenceKey)); },
    async writePreferences(value) { await write(preferenceKey, preferences(value)); },
    async readPlayerData() {
      const result = await parsePlayerData(await read(playerKey));
      assertCurrent();
      return result;
    },
    async writePlayerData(value: PlayerData) {
      assertCurrent();
      const parsed = await parsePlayerData(value);
      assertCurrent();
      if (!parsed) throw new Error("gamepix-invalid-player-projection");
      await write(playerKey, parsed);
    },
    async clear() {
      assertCurrent();
      await client.call("storage.remove", {key: preferenceKey}); await client.call("storage.remove", {key: playerKey});
    },
    async flush() { assertCurrent(); },
  };
  const locks = navigator.locks;
  const gate = new LocalAccountDeletionGate({
    crossContextLock: locks ? {
      runShared: operation => locks.request(prefix, {mode: "shared"}, operation),
      runExclusive: operation => locks.request(prefix, {mode: "exclusive"}, operation),
    } : null,
    requireCrossContextLock: true,
    readEpoch: () => owner.isCurrent() ? localStorage.getItem(epochKey) : "gamepix-retired",
    writeEpoch: epoch => { if (owner.isCurrent()) localStorage.setItem(epochKey, epoch); },
  });
  return {storage, gate: {
    isOpen: () => owner.isCurrent() && gate.isOpen(),
    close: () => gate.close(),
    run: operation => gate.run(() => { assertCurrent(); return operation(); }),
    runExclusive: operation => gate.runExclusive(() => { assertCurrent(); return operation(); }),
  }};
}
