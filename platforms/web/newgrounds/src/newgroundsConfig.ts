export type NewgroundsConfig = Readonly<{
  appId: string | null;
  apiEncryption: "unconfigured" | "disabled-in-project";
  cloudSave: Readonly<{slotId: number | null; origins: readonly string[]}>;
  scoreboards: Readonly<{mode: "unconfigured" | "high-score-descending"; totalWins: number | null;
    highestClassicLevel: number | null; bestDailyStreak: number | null}>;
  medals: Readonly<Record<string, number | null>>;
}>;
function object(value: unknown, keys?: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("newgrounds-invalid-config");
  const row = value as Record<string, unknown>;
  if (keys && (Object.keys(row).length !== keys.length || Object.keys(row).some(key => !keys.includes(key)))) {
    throw new Error("newgrounds-unknown-config-field");
  }
  return row;
}
const providerId = (value: unknown, minimum = 1): number | null => {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum || value > 2_147_483_647) throw new Error("newgrounds-invalid-config-id");
  return value;
};
export function parseNewgroundsConfig(value: unknown): NewgroundsConfig {
  const row = object(value, ["appId", "apiEncryption", "cloudSave", "scoreboards", "medals"]);
  if (row.appId !== null && (typeof row.appId !== "string" || !/^\d+:[A-Za-z0-9_-]+$/u.test(row.appId))) throw new Error("newgrounds-invalid-app-id");
  if (row.apiEncryption !== "unconfigured" && row.apiEncryption !== "disabled-in-project") throw new Error("newgrounds-invalid-encryption-setting");
  const cloud = object(row.cloudSave, ["slotId", "origins"]);
  if (!Array.isArray(cloud.origins)) throw new Error("newgrounds-invalid-save-origins");
  const origins = cloud.origins.map((value: unknown) => {
    if (typeof value !== "string") throw new Error("newgrounds-invalid-save-origin");
    const url = new URL(value);
    if (url.protocol !== "https:" || url.origin !== value || url.port ||
      !["newgrounds.io", "newgrounds.com", "ngfiles.com"].some(domain => url.hostname === domain || url.hostname.endsWith(`.${domain}`))) {
      throw new Error("newgrounds-save-origin-must-be-verified-provider-origin");
    }
    return value;
  });
  const boards = object(row.scoreboards, ["mode", "totalWins", "highestClassicLevel", "bestDailyStreak"]);
  if (boards.mode !== "unconfigured" && boards.mode !== "high-score-descending") throw new Error("newgrounds-invalid-board-mode");
  const medals = Object.fromEntries(Object.entries(object(row.medals)).map(([key, value]) => {
    if (!/^[a-z][a-z0-9_]*$/u.test(key)) throw new Error("newgrounds-invalid-medal-key");
    return [key, providerId(value)];
  }));
  return {appId: row.appId, apiEncryption: row.apiEncryption,
    cloudSave: {slotId: providerId(cloud.slotId, 0), origins},
    scoreboards: {mode: boards.mode, totalWins: providerId(boards.totalWins),
      highestClassicLevel: providerId(boards.highestClassicLevel), bestDailyStreak: providerId(boards.bestDailyStreak)}, medals};
}

/** This gate intentionally accepts no example app, board, medal or storage IDs. */
export function assertNewgroundsReleaseConfig(config: NewgroundsConfig): void {
  const missing: string[] = [];
  if (!config.appId) missing.push("real Newgrounds appId");
  if (config.apiEncryption !== "disabled-in-project") missing.push("reviewed API encryption setting (disabled-in-project)");
  if (config.cloudSave.slotId === null || config.cloudSave.origins.length === 0) missing.push("real cloud save slot and verified download origins");
  if (config.scoreboards.mode !== "high-score-descending" ||
    [config.scoreboards.totalWins, config.scoreboards.highestClassicLevel, config.scoreboards.bestDailyStreak].some(id => id === null)) {
    missing.push("three non-incremental, descending high-score boards");
  }
  const requiredMedals = ["first_win", "classic_5", "daily_completed", "perfect_guess", "lesson_learned", "streak_3"];
  if (requiredMedals.some(id => !config.medals[id]) || Object.values(config.medals).some(id => id === null)) missing.push("real achievement-to-medal mappings");
  const boardIds = [config.scoreboards.totalWins, config.scoreboards.highestClassicLevel, config.scoreboards.bestDailyStreak].filter(id => id !== null);
  if (new Set(boardIds).size !== boardIds.length) throw new Error("Newgrounds scoreboards must have distinct IDs");
  const medalIds = Object.values(config.medals).filter(id => id !== null);
  if (new Set(medalIds).size !== medalIds.length) throw new Error("Newgrounds medals must have distinct IDs");
  if (missing.length) throw new Error(`Newgrounds release blocked: configure ${missing.join("; ")}. No upload-ready archive was produced.`);
}

export function readNewgroundsConfig(): NewgroundsConfig {
  const value = document.querySelector<HTMLMetaElement>('meta[name="newgrounds-config"]')?.content;
  if (!value) throw new Error("newgrounds-config-missing");
  return parseNewgroundsConfig(JSON.parse(value));
}
