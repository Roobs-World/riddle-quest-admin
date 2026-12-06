import {afterEach, beforeEach, expect, it, jest} from "@jest/globals";
const cleanups: (() => void)[] = [];
jest.mock("react", () => ({useRef: <T>(current: T) => ({current}), useLayoutEffect: (effect: () => void | (() => void)) => {const cleanup = effect(); if (cleanup) cleanups.push(cleanup);}, useEffect: (effect: () => void | (() => void)) => {const cleanup = effect(); if (cleanup) cleanups.push(cleanup);}}));
jest.mock("../../../../observability/browserErrorReporter", () => ({captureBrowserException: jest.fn()}));
import {useHostBridgeLifecycle} from "../useHostBridgeLifecycle";
let doc: EventTarget & {visibilityState: string};
const originals = new Map<string, PropertyDescriptor | undefined>();
beforeEach(() => {doc = Object.assign(new EventTarget(), {visibilityState: "visible"}); for (const [key, value] of Object.entries({document: doc, window: new EventTarget()})) {originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, {value, configurable: true});}});
afterEach(() => {cleanups.splice(0).reverse().forEach(fn => fn()); for (const [key, value] of originals) {if (value) Object.defineProperty(globalThis, key, value); else Reflect.deleteProperty(globalThis, key);} originals.clear();});
function mount() {
  let pause!: () => void; let resume!: () => void;
  const post = jest.fn();
  useHostBridgeLifecycle({router: jest.fn(), postToGame: post, setNotice: jest.fn(), ownsMessage: () => true,
    lifecycle: {onPause: fn => {pause = fn; return () => {};}, onResume: fn => {resume = fn; return () => {};}}});
  return {post, pause, resume};
}
it("visibility cannot resume a still-paused provider", () => {
  const {post, pause, resume} = mount(); pause();
  doc.visibilityState = "hidden"; doc.dispatchEvent(new Event("visibilitychange"));
  doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange"));
  expect(post.mock.calls.map(call => (call[0] as {type: string}).type)).toEqual(["host:pause", "host:pause", "host:pause"]);
  resume(); expect(post).toHaveBeenLastCalledWith(expect.objectContaining({type: "host:resume"}));
});
it("provider completion cannot resume a hidden document", () => {
  const {post, pause, resume} = mount(); pause(); doc.visibilityState = "hidden"; resume();
  expect(post).toHaveBeenCalledTimes(1);
  doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange"));
  expect(post).toHaveBeenLastCalledWith(expect.objectContaining({type: "host:resume"}));
});
it("retired SDK callbacks cannot send lifecycle into a replacement game", () => {
  const {post, pause, resume} = mount(); cleanups.splice(0).reverse().forEach(fn => fn());
  pause(); resume(); doc.dispatchEvent(new Event("visibilitychange")); expect(post).not.toHaveBeenCalled();
});
