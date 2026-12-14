import {logger} from "firebase-functions";

export const DISCORD_QUEUE_HEALTH_SAMPLE = 20;
export const DISCORD_QUEUE_HEALTH_TIMEOUT_MS = 3000;
/** Two worker intervals distinguish a delayed receipt from ordinary scheduling. */
export const DISCORD_QUEUE_AGE_WARNING_MS = 10 * 60_000;

export type DiscordQueueOutcomes = {
  selected: number;
  completed: number;
  retired: number;
  deferred: number;
  interrupted: boolean;
};

type SampleCount = {lowerBound: number; capped: boolean};
const count = (size: number): SampleCount => ({lowerBound: size, capped: size > DISCORD_QUEUE_HEALTH_SAMPLE});

function timestampMillis(value: unknown): number | null {
  if (typeof value !== "object" || value === null || !("toMillis" in value) || typeof value.toMillis !== "function") return null;
  try {
    const result: unknown = value.toMillis();
    return typeof result === "number" && Number.isSafeInteger(result) && result >= 0 ? result : null;
  } catch {return null;}
}

/** At most 43 documents: two 21-row samples and one globally oldest pending receipt. */
export async function readDiscordQueueHealth(db: FirebaseFirestore.Firestore, nowMs = Date.now()) {
  const queue = db.collection("discordCommerceEvents");
  const pendingQuery = queue.where("state", "==", "pending");
  const [pending, due, oldest] = await Promise.all([
    pendingQuery.limit(DISCORD_QUEUE_HEALTH_SAMPLE + 1).get(),
    queue.where("nextAttemptAt", "<=", new Date(nowMs)).orderBy("nextAttemptAt").limit(DISCORD_QUEUE_HEALTH_SAMPLE + 1).get(),
    pendingQuery.orderBy("createdAt").limit(1).get(),
  ]);
  const invalidCreatedAtInSample = pending.docs.filter(document => {
    const createdAtMs = timestampMillis(document.data().createdAt);
    return createdAtMs === null || createdAtMs > nowMs;
  }).length;
  const oldestCreatedAtMs = timestampMillis(oldest.docs[0]?.data().createdAt);
  // Ordering omits missing fields; an invalid sampled clock cannot establish a global oldest age.
  const oldestPendingAgeMs = pending.empty ? 0 : invalidCreatedAtInSample > 0 || oldestCreatedAtMs === null || oldestCreatedAtMs > nowMs
    ? null : nowMs - oldestCreatedAtMs;
  const warnings: string[] = [];
  if (pending.size > DISCORD_QUEUE_HEALTH_SAMPLE) warnings.push("pending-sample-capped");
  if (due.size > DISCORD_QUEUE_HEALTH_SAMPLE) warnings.push("due-sample-capped");
  if (oldestPendingAgeMs === null) warnings.push("pending-age-unknown");
  else if (oldestPendingAgeMs >= DISCORD_QUEUE_AGE_WARNING_MS) warnings.push("pending-delivery-delay");
  return {observedAtMs: nowMs, pending: count(pending.size), due: count(due.size), oldestPendingAgeMs,
    invalidCreatedAtInSample, warnings};
}

/** Diagnostics cannot replace a delivery failure, delay processing indefinitely, or expose private job data. */
export async function reportDiscordQueueHealth(db: FirebaseFirestore.Firestore, outcomes: DiscordQueueOutcomes) {
  const safeOutcomes = {selected: outcomes.selected, completed: outcomes.completed, retired: outcomes.retired,
    deferred: outcomes.deferred, interrupted: outcomes.interrupted};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let entry: Parameters<typeof logger.write>[0];
  try {
    const health = await Promise.race([
      readDiscordQueueHealth(db),
      new Promise<never>((_, reject) => {timer = setTimeout(() => reject(new Error("discord-queue-health-timeout")), DISCORD_QUEUE_HEALTH_TIMEOUT_MS);}),
    ]);
    entry = {severity: outcomes.interrupted || outcomes.deferred > 0 || health.warnings.length > 0 ? "WARNING" : "INFO",
      message: "Discord commerce queue health", status: "available", ...health, outcomes: safeOutcomes};
  } catch {
    entry = {severity: "WARNING", message: "Discord commerce queue health", status: "unavailable", outcomes: safeOutcomes};
  } finally {clearTimeout(timer);}
  try {logger.write(entry);} catch { /* Health logging cannot interrupt payment processing. */ }
}
