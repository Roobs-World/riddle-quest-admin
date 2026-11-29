import {LiveRaceChallengeIdSchema} from "../../../../../src/races/contracts/raceLiveSchemas";
import {clearRedditShareHandoff, readRedditShareHandoff} from "./RedditShareHandoff";

export type RedditShareEntry = {v: 1; kind: "game"} | {v: 1; kind: "live-race"; challengeId: string};

export function parseRedditShareEntry(value: unknown): RedditShareEntry | null {
  if (typeof value !== "string" || value.length > 1024) return null;
  try {
    const entry: unknown = JSON.parse(value);
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
    const data = entry as Record<string, unknown>;
    if (data.v !== 1) return null;
    if (data.kind === "game" && Object.keys(data).length === 2) return {v: 1, kind: "game"};
    if (data.kind === "live-race" && Object.keys(data).length === 3 &&
      LiveRaceChallengeIdSchema.safeParse(data.challengeId).success)
      return {v: 1, kind: "live-race", challengeId: data.challengeId as string};
  } catch { /* Malformed entry data cannot change gameplay or identity. */ }
  return null;
}

export function encodeRedditShareEntry(entry: RedditShareEntry): string {
  const data = JSON.stringify(entry);
  if (!parseRedditShareEntry(data)) throw new Error("invalid-reddit-share-entry");
  return data;
}

export function readRedditShareEntry(now = Date.now()): RedditShareEntry | null {
  const entry = parseRedditShareEntry(readRedditShareHandoff(now));
  if (entry?.kind !== "live-race") clearRedditShareEntry();
  return entry;
}

export function clearRedditShareEntry(): void {
  clearRedditShareHandoff();
}
