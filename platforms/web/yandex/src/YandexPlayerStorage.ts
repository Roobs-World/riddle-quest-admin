import type {PlatformPreferences, PlatformStorage, PlayerData} from "../../../../src/platform/contracts/capabilities";
import {parseSavedGame} from "../../../../src/accounts/browser/playerState/playerDataValidation";
import type {YandexPlayer} from "./yandexSdk";
import type {YandexRuntime} from "./YandexRuntime";

const PREFERENCES = "riddleQuestPreferencesV1";
const CHECKPOINT = "riddleQuestCheckpointV1";
const MAX_BYTES = 180_000;
const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

export function parseYandexPreferences(value: unknown): PlatformPreferences {
  if (!record(value)) throw new Error("yandex-preferences-invalid");
  const result: PlatformPreferences = {};
  if (typeof value.locale === "string" && /^[a-z]{2}$/u.test(value.locale)) result.locale = value.locale;
  for (const key of ["muted", "reducedMotion", "onboardingComplete"] as const) {
    if (typeof value[key] === "boolean") result[key] = value[key];
  }
  return result;
}

function checkpoint(value: unknown): PlayerData | null {
  if (value === undefined || value === null) return null;
  if (!record(value) || value.schemaVersion !== 1 || !Number.isSafeInteger(value.updatedAt) || (value.updatedAt as number) < 0) {
    throw new Error("yandex-checkpoint-invalid");
  }
  const activeGame = value.activeGame === null || value.activeGame === undefined ? null : parseSavedGame(value.activeGame);
  if (value.activeGame !== undefined && value.activeGame !== null && !activeGame) throw new Error("yandex-checkpoint-invalid");
  // Profile, wallet, XP, achievements and progression always come from Firebase authority.
  return {schemaVersion: 1, updatedAt: value.updatedAt as number, activeGame};
}

/** Client preferences and resumable draft cache only; never an economy or account authority. */
export class YandexPlayerStorage implements PlatformStorage {
  private readonly player: YandexPlayer;
  private readonly runtime: YandexRuntime;
  private loaded = false;
  private preferences: PlatformPreferences = {};
  private projection: PlayerData | null = null;
  private tail: Promise<void> = Promise.resolve();
  private writeFailed = false;
  constructor(player: YandexPlayer, runtime: YandexRuntime) {this.player = player; this.runtime = runtime;}

  async load(): Promise<void> {
    this.runtime.assertCurrent();
    if (this.loaded) throw new Error("yandex-player-data-already-loaded");
    const data = await this.player.getData([PREFERENCES, CHECKPOINT]);
    this.runtime.assertCurrent();
    if (!record(data)) throw new Error("yandex-player-data-invalid");
    const preferences = data[PREFERENCES] === undefined || data[PREFERENCES] === null ? {} : parseYandexPreferences(data[PREFERENCES]);
    const projection = checkpoint(data[CHECKPOINT]);
    this.preferences = preferences; this.projection = projection; this.loaded = true;
  }
  private assertLoaded(): void {
    this.runtime.assertCurrent();
    if (!this.loaded) throw new Error("yandex-player-data-not-loaded");
  }
  private enqueue(operation: () => Promise<void>): Promise<void> {
    const result = this.tail.then(async () => {
      this.assertLoaded();
      try {await operation(); this.runtime.assertCurrent(); this.writeFailed = false;}
      catch (error) {this.writeFailed = true; throw error;}
    });
    this.tail = result.catch(() => undefined);
    return result;
  }
  private async persist(preferences: PlatformPreferences, projection: PlayerData | null): Promise<void> {
    const data = {[PREFERENCES]: preferences, [CHECKPOINT]: projection};
    if (new TextEncoder().encode(JSON.stringify(data)).byteLength > MAX_BYTES) throw new Error("yandex-player-data-too-large");
    this.runtime.assertCurrent();
    await this.player.setData(data, true);
    this.runtime.assertCurrent();
    this.preferences = preferences; this.projection = projection;
  }
  async readPreferences(): Promise<PlatformPreferences> {
    await this.tail; this.assertLoaded(); return {...this.preferences};
  }
  async readPlayerData(): Promise<PlayerData | null> {
    await this.tail; this.assertLoaded();
    return this.projection ? checkpoint(JSON.parse(JSON.stringify(this.projection))) : null;
  }
  writePreferences(value: PlatformPreferences): Promise<void> {
    const next = parseYandexPreferences(value);
    return this.enqueue(() => this.persist(next, this.projection));
  }
  writePlayerData(value: PlayerData): Promise<void> {
    const next = checkpoint(JSON.parse(JSON.stringify(value)));
    return this.enqueue(() => this.persist(this.preferences, next));
  }
  clear(): Promise<void> {return this.enqueue(() => this.persist({}, null));}
  async flush(): Promise<void> {
    await this.tail; this.assertLoaded();
    if (this.writeFailed) throw new Error("yandex-player-data-save-failed");
  }
}
