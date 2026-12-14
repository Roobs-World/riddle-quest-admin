import {afterEach, beforeEach, expect, it, jest} from "@jest/globals";
import {loadRedditGatewayForLoopbackTests} from "./redditGatewayModule.test-support";
import {parsePayloadEnvelope, protectPayload} from "../../../../../src/platform/transport/payloadProtection";
import {createRedditStartupDiagnostic, readRedditStartupDiagnostic, RedditStartupRequestError} from "../shared/redditStartupDiagnostic";

let requestRedditGateway: ReturnType<typeof loadRedditGatewayForLoopbackTests>["requestRedditGateway"];
const privateMarker = "private-token-player-url-must-not-appear";
let warning: ReturnType<typeof jest.spyOn>;

beforeEach(() => {
  ({requestRedditGateway} = loadRedditGatewayForLoopbackTests());
  Object.defineProperty(globalThis, "location", {value: {origin: "https://startup-fixture.example"}, configurable: true});
  warning = jest.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {jest.useRealTimers(); jest.restoreAllMocks();});

it("preserves only static response decoding metadata when a protected response is invalid", async () => {
  jest.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({error: privateMarker}, {status: 403}));
  const error = await requestRedditGateway("/api/session").catch(error => error);
  expect(error).toMatchObject({message: "payload-protection-invalid", diagnostic: {phase: "session", stage: "decode-response", status: 403}});
  expect(JSON.stringify(warning.mock.calls)).not.toContain(privateMarker);
  expect(warning).toHaveBeenCalledTimes(1);
  expect(JSON.parse(warning.mock.calls[0][0] as string)).toEqual({event: "rq-reddit-startup", runtime: "browser", phase: "session", stage: "decode-response", status: 403});
});

it("distinguishes request preparation, fetch failure and deadline without retaining exceptions", async () => {
  const fetcher = jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error(privateMarker));
  Object.defineProperty(globalThis, "location", {value: {origin: "http://not-loopback.example"}, configurable: true});
  await expect(requestRedditGateway("/api/session")).rejects.toMatchObject({diagnostic: {phase: "session", stage: "prepare-request", status: null}});
  expect(fetcher).not.toHaveBeenCalled();
  Object.defineProperty(globalThis, "location", {value: {origin: "https://startup-fixture.example"}, configurable: true});
  const network = await requestRedditGateway("/api/storage/read").catch(error => error);
  expect(network).toMatchObject({diagnostic: {phase: "storage-read", stage: "send-request", status: null}});
  expect(network.cause).toBeUndefined();
  fetcher.mockRejectedValue(Object.assign(new Error(privateMarker), {code: "deadline-exceeded"}));
  await expect(requestRedditGateway("/api/storage/write")).rejects.toMatchObject({code: "deadline-exceeded", message: "reddit-gateway-request-timed-out", diagnostic: {phase: "storage-write", stage: "deadline", status: null}});
  expect(JSON.stringify(warning.mock.calls)).not.toContain(privateMarker);
});

it("preserves decoded failures and success behavior while avoiding duplicate or successful logs", async () => {
  let status = 502;
  jest.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
    const request = parsePayloadEnvelope(JSON.parse(init!.body as string));
    const payload = await protectPayload(status === 200 ? {ok: true} : {ok: false, error: privateMarker},
      {operation: "/api/session", direction: "response", requestId: request.requestId});
    return Response.json(payload, {status});
  });
  await expect(requestRedditGateway("/api/session")).resolves.toMatchObject({ok: false, status: 502,
    payload: {ok: false, error: privateMarker}, startupDiagnostic: {phase: "session", stage: "response-rejected", status: 502}});
  expect(warning).toHaveBeenCalledTimes(1);
  status = 200;
  await expect(requestRedditGateway("/api/session")).resolves.toEqual({ok: true, status: 200, payload: {ok: true}});
  expect(warning).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(warning.mock.calls)).not.toContain(privateMarker);
});

it("keeps non-startup failures unchanged and redacts metadata before it reaches an error view", async () => {
  const original = new Error(privateMarker);
  jest.spyOn(globalThis, "fetch").mockRejectedValue(original);
  await expect(requestRedditGateway("/api/game/profile.load")).rejects.toBe(original);
  expect(warning).not.toHaveBeenCalled();
  const diagnostic = createRedditStartupDiagnostic(privateMarker as "session", privateMarker as "deadline", Infinity);
  expect(diagnostic).toEqual({phase: "initialization", stage: "state-validation", status: null});
  expect(Object.isFrozen(diagnostic)).toBe(true);
  const error = new RedditStartupRequestError(createRedditStartupDiagnostic("session", "decode-response", 200));
  expect(readRedditStartupDiagnostic(error)).toEqual({phase: "session", stage: "decode-response", status: 200});
  expect(readRedditStartupDiagnostic({diagnostic: {phase: privateMarker}})).toBeUndefined();
});

it("keeps repeated storage failures silent after the first phase warning", async () => {
  jest.spyOn(globalThis, "fetch").mockRejectedValue(new Error(privateMarker));
  for (let attempt = 0; attempt < 12; attempt++) {
    await expect(requestRedditGateway("/api/storage/write")).rejects.toMatchObject({diagnostic: {phase: "storage-write", stage: "send-request", status: null}});
  }
  expect(warning).toHaveBeenCalledTimes(1);
});

it("retains the real request deadline and its safe diagnostic without accepting a late result", async () => {
  jest.useFakeTimers();
  let started!: () => void;
  const requestStarted = new Promise<void>(resolve => {started = resolve;});
  let signal: AbortSignal | null | undefined;
  const fetcher = jest.spyOn(globalThis, "fetch").mockImplementation((_input, init) => {
    signal = init?.signal;
    started();
    return new Promise<Response>(() => undefined);
  });
  const pending = requestRedditGateway("/api/session");
  const rejected = expect(pending).rejects.toMatchObject({code: "deadline-exceeded", message: "reddit-gateway-request-timed-out",
    diagnostic: {phase: "session", stage: "deadline", status: null}});
  await requestStarted;
  await jest.advanceTimersByTimeAsync(15_000);
  await rejected;
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(signal?.aborted).toBe(true);
  expect(jest.getTimerCount()).toBe(0);
  expect(warning).toHaveBeenCalledTimes(1);
});
