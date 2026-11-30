/** Provider scope derived exclusively from an authenticated game-owned identity. */
export type RaceProviderScope = "jest" | "facebook" | "reddit" | "android" | "crazygames";
/** Identifies a validated provider namespace without trusting client-supplied scope. */
export function raceProviderScope(userId: string): RaceProviderScope | undefined {
  /** Provides match behavior. */
  const match = /^(jest|facebook|reddit|crazygames)_[a-f0-9]{40}$/.exec(userId);
  if (match?.[1] === "jest" || match?.[1] === "facebook" || match?.[1] === "reddit" || match?.[1] === "crazygames") return match[1];
  // Android keeps Firebase-generated identities; canonical profile validation is required at entry.
  return /^[A-Za-z0-9]{28}$/.test(userId) ? "android" : undefined;
}
