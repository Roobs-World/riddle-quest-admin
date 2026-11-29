import {createGameMessageRouter} from "../bridgeRouter";
import {useGameMessageListener} from "../useGameBridgeLifecycle";
import {captureBrowserException} from "../../../../observability/browserErrorReporter";
import {HOST_TO_GAME_EVENT} from "../localBridge";

const mockCleanups: Array<() => void> = [];
jest.mock("react", () => ({useLayoutEffect: (effect: () => () => void) => {mockCleanups.push(effect());},
  useEffect: jest.fn(), useRef: (value: unknown) => ({current: value})}));
jest.mock("../../../../observability/browserErrorReporter", () => ({captureBrowserException: jest.fn()}));
jest.mock("../../../../localization/browser/i18n", () => ({tr: () => "The game bridge received an invalid message."}));

const listeners = new Map<string, EventListener>();
const host = {};
const handlers = {init: jest.fn(), authState: jest.fn(), riddleLoaded: jest.fn(), operationResult: jest.fn(), pause: jest.fn(), resume: jest.fn()};
const flush = () => new Promise<void>(resolve => setImmediate(resolve));
const message = (data: unknown, origin = "https://game.example", source = host) => {
  listeners.get("message")?.({data, origin, source} as unknown as Event);
};

beforeEach(() => {
  jest.clearAllMocks(); listeners.clear(); mockCleanups.length = 0;
  Object.defineProperty(globalThis, "window", {value: {location: {origin: "https://game.example"}, parent: host,
    addEventListener: (name: string, listener: EventListener) => {listeners.set(name, listener);},
    removeEventListener: (name: string) => {listeners.delete(name);}}, configurable: true});
});
afterEach(() => {for (const cleanup of mockCleanups) cleanup();});

it("ignores foreign SDK traffic without interpreting it as a host message or showing errors", async () => {
  const router = jest.fn(async () => undefined), postToHost = jest.fn();
  useGameMessageListener({router, postToHost});
  for (const data of [null, [], "host:pause", {type: "devvit-internal", realtime: {}},
    {type: "devvit-message", data: {}}, {type: "game:ready"}, {payload: {coins: 100}}]) message(data);
  await flush();
  expect(router).not.toHaveBeenCalled(); expect(postToHost).not.toHaveBeenCalled();
  expect(captureBrowserException).not.toHaveBeenCalled();
});

it("keeps source/origin restrictions and routes valid host messages through the real parser", async () => {
  const router = createGameMessageRouter(handlers), postToHost = jest.fn();
  await router({type: "host:pause", payload: {}}); handlers.pause.mockClear();
  useGameMessageListener({router, postToHost});
  message({type: "host:pause", payload: {}}, "https://other.example");
  message({type: "host:pause", payload: {}}, "https://game.example", {});
  await flush(); expect(handlers.pause).not.toHaveBeenCalled();
  message({type: "host:pause", payload: {}}); await flush();
  expect(handlers.pause).toHaveBeenCalledTimes(1); expect(postToHost).not.toHaveBeenCalled();
});

it.each([{type: "host:unknown", payload: {}}, {type: "host:init", payload: {coins: 100}}])(
  "rejects malformed claimed host messages and keeps diagnostics out of visible copy: %j", async data => {
    const router = createGameMessageRouter(handlers), postToHost = jest.fn();
    await router({type: "host:pause", payload: {}}); handlers.pause.mockClear();
    useGameMessageListener({router, postToHost}); message(data); await flush();
    expect(handlers.init).not.toHaveBeenCalled(); expect(captureBrowserException).toHaveBeenCalledTimes(1);
    expect(postToHost).toHaveBeenCalledWith(expect.objectContaining({type: "game:error",
      payload: {message: "The game bridge received an invalid message."}}));
    expect(JSON.stringify(postToHost.mock.calls)).not.toContain("invalid_union");
  },
);

it("keeps the dedicated local bridge strict even for an unrecognized event shape", async () => {
  const router = jest.fn(async () => {throw new Error("private schema diagnostics");}), postToHost = jest.fn();
  useGameMessageListener({router, postToHost});
  listeners.get(HOST_TO_GAME_EVENT)?.({detail: {type: "unknown"}} as unknown as Event); await flush();
  expect(router).toHaveBeenCalledTimes(1); expect(postToHost).toHaveBeenCalledTimes(1);
  expect(JSON.stringify(postToHost.mock.calls)).not.toContain("private schema diagnostics");
});

it("does not deliver a late parser failure after listener retirement", async () => {
  let reject!: (error: Error) => void;
  const router = jest.fn(() => new Promise<void>((_resolve, failure) => {reject = failure;})), postToHost = jest.fn();
  useGameMessageListener({router, postToHost}); message({type: "host:pause", payload: {}});
  mockCleanups[0](); reject(new Error("late failure")); await flush();
  expect(postToHost).not.toHaveBeenCalled(); expect(captureBrowserException).not.toHaveBeenCalled();
});
