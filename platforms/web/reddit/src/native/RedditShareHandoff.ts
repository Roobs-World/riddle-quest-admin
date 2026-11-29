import {context, getShareData} from "@devvit/client";
import {readBrowserStorage, removeBrowserStorage, writeBrowserStorage} from "../../../../../src/platform/browser/storage/browserStorage";

const ENTRY_KEY = "riddleQuestRedditShareEntryV1";
const MAX_AGE_MS = 15 * 60_000;

/** Carries bounded untrusted host data across inline expansion; the game validates it before offering acceptance. */
export function readRedditShareHandoff(now = Date.now()): string | undefined {
  const incoming = getShareData();
  const postId = typeof context.postId === "string" && /^t3_[a-z0-9]+$/.test(context.postId) ? context.postId : undefined;
  if (incoming !== undefined) {
    if (typeof incoming === "string" && incoming.length <= 1024 && postId) {
      writeBrowserStorage("session", ENTRY_KEY, JSON.stringify({postId, expiresAt: now + MAX_AGE_MS, data: incoming}));
      return incoming;
    }
    clearRedditShareHandoff();
    return undefined;
  }
  try {
    const saved: unknown = JSON.parse(readBrowserStorage("session", ENTRY_KEY) ?? "null");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
      const value = saved as Record<string, unknown>;
      if (Object.keys(value).length === 3 && postId && value.postId === postId &&
        typeof value.expiresAt === "number" && Number.isSafeInteger(value.expiresAt) &&
        value.expiresAt > now && value.expiresAt <= now + MAX_AGE_MS &&
        typeof value.data === "string" && value.data.length <= 1024) return value.data;
    }
  } catch { /* Browser storage is optional and never supplies account authority. */ }
  clearRedditShareHandoff();
  return undefined;
}

export function clearRedditShareHandoff(): void {
  removeBrowserStorage("session", ENTRY_KEY);
}
