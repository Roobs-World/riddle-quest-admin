import type {RedisClient} from "@devvit/web/server";
import {REDDIT_LIVE_REFRESH_CHANNEL, REDDIT_LIVE_REFRESH_MESSAGE} from "../shared/redditRealtime.ts";

const CLAIM_KEY = "riddle-quest:live-refresh:v1";
export const REDDIT_LIVE_SIGNAL_DEADLINE_MS = 250;

/** Only successful mutations may request a public, answer-free wake-up. */
export function shouldSignalRedditLiveMutation(operation: string, input: unknown, result: {status: number; payload: unknown}): boolean {
  if (result.status < 200 || result.status >= 300 || typeof result.payload !== "object" ||
      result.payload === null || !("ok" in result.payload) || result.payload.ok !== true) return false;
  if (operation === "race.live.join") return true;
  if (operation === "race.live.retire") {
    const acknowledgement = "result" in result.payload ? result.payload.result : undefined;
    return typeof acknowledgement === "object" && acknowledgement !== null &&
      "status" in acknowledgement && acknowledgement.status === "retired";
  }
  return operation === "race.live.update" && typeof input === "object" && input !== null &&
    "action" in input && ["ready", "guess", "hint", "skip", "leave"].includes(String(input.action));
}

/** Installation-scoped throttling is optional transport state; Firebase remains authoritative. */
export async function publishRedditLiveSignal(input: {
  redis: Pick<RedisClient, "set">;
  send(channel: string, message: typeof REDDIT_LIVE_REFRESH_MESSAGE): Promise<void>;
  now?: () => number;
}): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const work = async () => {
    const now = (input.now ?? Date.now)();
    if (!Number.isSafeInteger(now) || now < 0) return;
    if (await input.redis.set(CLAIM_KEY, "1", {nx: true, expiration: new Date(now + 1_000)}) !== "OK") return;
    await input.send(REDDIT_LIVE_REFRESH_CHANNEL, REDDIT_LIVE_REFRESH_MESSAGE);
  };
  try {
    await Promise.race([
      work().catch(() => undefined),
      new Promise<void>(resolve => {timer = setTimeout(resolve, REDDIT_LIVE_SIGNAL_DEADLINE_MS);}),
    ]);
  } finally {clearTimeout(timer);}
}
