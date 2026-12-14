import policy from "./gameId.policy.json";

export const crazyGamesGameIdPattern = new RegExp(policy.pattern, "u");

/** Bounds an opaque configured ID without changing the signed identity value. */
export function isCrazyGamesGameId(value: unknown): value is string {
  return typeof value === "string" && crazyGamesGameIdPattern.test(value);
}
