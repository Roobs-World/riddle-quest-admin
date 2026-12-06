import {logger} from "firebase-functions";
import {DISCORD_QUEUE_HEALTH_TIMEOUT_MS, readDiscordQueueHealth, reportDiscordQueueHealth} from "../queueHealth";

jest.mock("firebase-functions", () => ({logger: {write: jest.fn()}}));

type Row = Record<string, unknown>;
const time = (value: number) => ({toMillis: () => value});
const millis = (value: unknown): unknown => value instanceof Date ? value.getTime() :
  typeof value === "object" && value !== null && "toMillis" in value ? (value as ReturnType<typeof time>).toMillis() : value;

/** A bounded read-only fixture evaluates queries against independent private queue records. */
function database(rows: Row[]) {
  const reads: {limit: number; order?: string}[] = [];
  class Query {
    constructor(private selected: Row[], private order?: string, private maximum = Infinity) {}
    where(field: string, operator: string, value: unknown) {
      return new Query(this.selected.filter(row => operator === "==" ? row[field] === value :
        row[field] !== undefined && (millis(row[field]) as number) <= (millis(value) as number)), this.order, this.maximum);
    }
    orderBy(field: string) {
      return new Query(this.selected.filter(row => row[field] !== undefined).sort((a, b) =>
        Number(millis(a[field])) - Number(millis(b[field]))), field, this.maximum);
    }
    limit(maximum: number) {return new Query(this.selected, this.order, maximum);}
    async get() {
      reads.push({limit: this.maximum, order: this.order});
      const docs = this.selected.slice(0, this.maximum).map(row => ({id: "private-receipt", data: () => row}));
      return {docs, size: docs.length, empty: docs.length === 0};
    }
  }
  return {db: {collection: () => new Query(rows)} as unknown as FirebaseFirestore.Firestore, reads};
}

const outcomes = {selected: 2, completed: 1, retired: 0, deferred: 1, interrupted: false};

afterEach(() => {jest.useRealTimers(); jest.clearAllMocks();});

it("counts only pending and due work and reads the oldest receipt beyond the sample and retry window", async () => {
  const rows: Row[] = Array.from({length: 25}, (_, index) => ({state: "pending", createdAt: time(900_000 + index), nextAttemptAt: time(950_000)}));
  rows.push({state: "pending", createdAt: time(100_000), nextAttemptAt: time(2_000_000)});
  rows.push({state: "completed", createdAt: time(0)});
  const fixture = database(rows);
  await expect(readDiscordQueueHealth(fixture.db, 1_000_000)).resolves.toMatchObject({
    pending: {lowerBound: 21, capped: true}, due: {lowerBound: 21, capped: true},
    oldestPendingAgeMs: 900_000, invalidCreatedAtInSample: 0,
    warnings: ["pending-sample-capped", "due-sample-capped", "pending-delivery-delay"],
  });
  expect(fixture.reads.map(read => read.limit).sort((a, b) => a - b)).toEqual([1, 21, 21]);
});

it("reports an empty queue separately from an unknown oldest timestamp", async () => {
  await expect(readDiscordQueueHealth(database([]).db, 1_000_000)).resolves.toMatchObject({
    pending: {lowerBound: 0, capped: false}, due: {lowerBound: 0, capped: false}, oldestPendingAgeMs: 0, warnings: [],
  });
  for (const createdAt of [undefined, "bad-clock", time(1_000_001), {toMillis() {throw new Error("private clock payload");}}]) {
    await expect(readDiscordQueueHealth(database([{state: "pending", createdAt, nextAttemptAt: time(2_000_000)}]).db, 1_000_000)).resolves.toMatchObject({
      pending: {lowerBound: 1, capped: false}, due: {lowerBound: 0, capped: false},
      oldestPendingAgeMs: null, invalidCreatedAtInSample: 1, warnings: ["pending-age-unknown"],
    });
  }
});

it("marks exactly twenty rows uncapped and describes the worker's timestamp query independently of state", async () => {
  const rows: Row[] = Array.from({length: 20}, () => ({state: "pending", createdAt: time(900_000), nextAttemptAt: time(2_000_000)}));
  rows.push({state: "completed", createdAt: time(0), nextAttemptAt: time(950_000)});
  await expect(readDiscordQueueHealth(database(rows).db, 1_000_000)).resolves.toMatchObject({
    pending: {lowerBound: 20, capped: false}, due: {lowerBound: 1, capped: false}, oldestPendingAgeMs: 100_000, warnings: [],
  });
});

it("emits only aggregate health and allowlisted outcomes, never queued identity or receipt values", async () => {
  const db = database([{state: "pending", createdAt: time(Date.now() - 50), nextAttemptAt: time(Date.now() + 60_000),
    uid: "private-uid", entitlementId: "private-entitlement", identityId: "private-identity"}]).db;
  await reportDiscordQueueHealth(db, {...outcomes, privateToken: "private-token"} as typeof outcomes);
  const entry = jest.mocked(logger.write).mock.calls[0][0];
  expect(entry).toMatchObject({status: "available", severity: "WARNING", outcomes});
  expect(JSON.stringify(entry)).not.toMatch(/private|uid|entitlement|identity|token/i);
});

it("records unavailable health without leaking a read error or failing the worker", async () => {
  const db = {collection() {throw new Error("secret firestore payload");}} as unknown as FirebaseFirestore.Firestore;
  await expect(reportDiscordQueueHealth(db, outcomes)).resolves.toBeUndefined();
  expect(logger.write).toHaveBeenCalledWith({severity: "WARNING", message: "Discord commerce queue health", status: "unavailable", outcomes});
  jest.mocked(logger.write).mockImplementationOnce(() => {throw new Error("logger offline");});
  await expect(reportDiscordQueueHealth(db, outcomes)).resolves.toBeUndefined();
});

it("bounds health waiting when Firestore never answers", async () => {
  jest.useFakeTimers();
  const query = {where() {return this;}, orderBy() {return this;}, limit() {return this;}, get: () => new Promise(() => {})};
  const db = {collection: () => query} as unknown as FirebaseFirestore.Firestore;
  const pending = reportDiscordQueueHealth(db, outcomes);
  await jest.advanceTimersByTimeAsync(DISCORD_QUEUE_HEALTH_TIMEOUT_MS);
  await expect(pending).resolves.toBeUndefined();
  expect(logger.write).toHaveBeenCalledWith(expect.objectContaining({status: "unavailable"}));
});
