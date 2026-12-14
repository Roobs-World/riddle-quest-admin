/** Public installation traffic contains invalidations only, never player or game state. */
export const REDDIT_LIVE_REFRESH_CHANNEL = "rq_live_refresh_v1";
export const REDDIT_LIVE_REFRESH_MESSAGE = {type: "race-refresh", version: 1} as const;

export function isRedditLiveRefresh(value: unknown): boolean {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    Object.keys(value).length === 2 && "type" in value && value.type === "race-refresh" &&
    "version" in value && value.version === 1;
}
