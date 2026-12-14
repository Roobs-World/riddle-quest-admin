import {admin} from "../../../../../../firebase-functions/src/shared/firebaseAdmin";
import {logger} from "firebase-functions";
import {discordCommerceCatalog} from "../catalog";
import {reconcileDiscordForUser} from "../reconcile";
import {DISCORD_QUEUE_HEALTH_TIMEOUT_MS, reportDiscordQueueHealth} from "../queueHealth";
import {processDiscordCommerceEvents} from "../webhook";

jest.mock("../../../../../../firebase-functions/src/shared/firebaseAdmin", () => ({admin: {
  firestore: Object.assign(jest.fn(), {FieldValue: {delete: () => "deleted-field"}}),
}}));
jest.mock("firebase-functions", () => ({logger: {write: jest.fn()}}));
jest.mock("../../../../../../firebase-functions/src/shared/sentryHandlers", () => ({
  onRequestWithSentry: jest.fn((_name, _options, handler) => handler),
  onScheduleWithSentry: jest.fn((_name, _options, handler) => handler),
}));
jest.mock("../../../../../../firebase-functions/src/shared/accountDeletion", () => ({
  runWithJestAccountOperationLease: jest.fn((_uid, _seconds, operation) => operation()),
}));
jest.mock("../../auth/config", () => ({discordBotToken: {}, discordApplicationId: () => "123", snowflake: (value: unknown) => typeof value === "string" && /^\d+$/u.test(value)}));
jest.mock("../../auth/identity", () => ({DISCORD_IDENTITIES: "discordIdentities", isDiscordUid: (value: string) => value.startsWith("discord_"), validDiscordGeneration: (value: number) => value === 1}));
jest.mock("../../api/client", () => ({discordObject: (value: unknown) => value}));
jest.mock("../catalog", () => ({discordCommerceCatalog: jest.fn()}));
jest.mock("../reconcile", () => ({reconcileDiscordForUser: jest.fn()}));
jest.mock("../queueHealth", () => ({...jest.requireActual("../queueHealth"), reportDiscordQueueHealth: jest.fn()}));

const run = processDiscordCommerceEvents as unknown as () => Promise<void>;
const catalog = jest.mocked(discordCommerceCatalog);
const reconcile = jest.mocked(reconcileDiscordForUser);

function fixture(kind: "active" | "retired" | "invalid" = "active") {
  const data = {uid: kind === "invalid" ? "wrong" : "discord_private", generation: 1, identityId: "private-binding", entitlementId: "123456789", attempts: 0};
  const update = jest.fn().mockResolvedValue(undefined);
  const page = {size: 1, empty: false, docs: [{data: () => data, ref: {update}}]};
  const get = jest.fn().mockResolvedValue(page);
  const query = {where: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(), limit: jest.fn().mockReturnThis(), get};
  const db = {collection: jest.fn(path => path === "discordCommerceEvents" ? query : {
    doc: () => ({get: async () => ({data: () => ({uid: data.uid, accountGeneration: 1, status: kind === "retired" ? "deleted" : "active"})})}),
  })};
  jest.mocked(admin.firestore).mockReturnValue(db as unknown as FirebaseFirestore.Firestore);
  return {db, query, get, update, page};
}

beforeEach(() => {
  jest.clearAllMocks();
  catalog.mockReturnValue({enabled: true, test: true, products: []});
  reconcile.mockResolvedValue({enabled: true, grants: [], next: null});
  jest.mocked(reportDiscordQueueHealth).mockResolvedValue(undefined);
});
afterEach(() => jest.useRealTimers());

it("does not read or process a disabled payment queue", async () => {
  catalog.mockReturnValue({enabled: false, test: false, products: []});
  await run();
  expect(admin.firestore).not.toHaveBeenCalled();
  expect(reportDiscordQueueHealth).not.toHaveBeenCalled();
});

it("retains the two-job selection and emits completed outcomes after durable acknowledgement", async () => {
  const {db, query, update} = fixture();
  await run();
  expect(query.limit).toHaveBeenCalledWith(2);
  expect(reconcile).toHaveBeenCalledWith("discord_private", 1, {entitlementId: "123456789"});
  expect(update).toHaveBeenCalledWith(expect.objectContaining({state: "completed", nextAttemptAt: "deleted-field"}));
  expect(reportDiscordQueueHealth).toHaveBeenCalledWith(db, {selected: 1, completed: 1, retired: 0, deferred: 0, interrupted: false});
});

it("reports retired owners without calling fulfillment", async () => {
  const {db, update} = fixture("retired");
  await run();
  expect(reconcile).not.toHaveBeenCalled();
  expect(update).toHaveBeenCalledWith(expect.objectContaining({state: "retired"}));
  expect(reportDiscordQueueHealth).toHaveBeenCalledWith(db, {selected: 1, completed: 0, retired: 1, deferred: 0, interrupted: false});
});

it("preserves existing backoff on failed fulfillment and reports the deferred outcome", async () => {
  const {db, update} = fixture();
  reconcile.mockRejectedValueOnce(new Error("provider unavailable"));
  const start = Date.now();
  await run();
  expect(update).toHaveBeenCalledWith({attempts: 1, nextAttemptAt: expect.any(Date)});
  expect(update.mock.calls[0][0].nextAttemptAt.getTime()).toBeGreaterThanOrEqual(start + 60_000);
  expect(reportDiscordQueueHealth).toHaveBeenCalledWith(db, {selected: 1, completed: 0, retired: 0, deferred: 1, interrupted: false});
});

it("reports interruption while retaining the original worker failure", async () => {
  const {db} = fixture("invalid");
  await expect(run()).rejects.toThrow("discord-invalid-event-job");
  expect(reportDiscordQueueHealth).toHaveBeenCalledWith(db, {selected: 1, completed: 0, retired: 0, deferred: 0, interrupted: true});
});

it("reports a failed worker query without manufacturing selected or successful work", async () => {
  const {db, get} = fixture();
  const failure = new Error("query unavailable"); get.mockRejectedValueOnce(failure);
  await expect(run()).rejects.toBe(failure);
  expect(reportDiscordQueueHealth).toHaveBeenCalledWith(db, {selected: 0, completed: 0, retired: 0, deferred: 0, interrupted: true});
});

it.each(["read", "logger"])("keeps the worker error when actual health %s fails", async failureKind => {
  const {get, page} = fixture("invalid");
  jest.mocked(reportDiscordQueueHealth).mockImplementation(jest.requireActual<typeof import("../queueHealth")>("../queueHealth").reportDiscordQueueHealth);
  if (failureKind === "read") get.mockResolvedValueOnce(page).mockRejectedValue(new Error("private query details"));
  else jest.mocked(logger.write).mockImplementationOnce(() => {throw new Error("logger offline");});
  await expect(run()).rejects.toThrow("discord-invalid-event-job");
  expect(logger.write).toHaveBeenCalled();
  expect(JSON.stringify(jest.mocked(logger.write).mock.calls)).not.toContain("private");
});

it("keeps the worker error after the actual health query deadline", async () => {
  jest.useFakeTimers();
  const {get, page} = fixture("invalid");
  get.mockResolvedValueOnce(page).mockImplementation(() => new Promise(() => {}));
  jest.mocked(reportDiscordQueueHealth).mockImplementation(jest.requireActual<typeof import("../queueHealth")>("../queueHealth").reportDiscordQueueHealth);
  const result = run().catch(error => error);
  await jest.advanceTimersByTimeAsync(DISCORD_QUEUE_HEALTH_TIMEOUT_MS);
  expect(await result).toEqual(new Error("discord-invalid-event-job"));
  expect(logger.write).toHaveBeenCalledWith(expect.objectContaining({status: "unavailable"}));
});
