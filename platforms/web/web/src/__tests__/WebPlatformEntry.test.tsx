import {afterEach, beforeEach, expect, it, jest} from "@jest/globals";
import {renderToStaticMarkup} from "react-dom/server";
import type {PlayHostApp} from "../../../../../src/app/components/PlayHostApp";
import type {YouTubeSdkPort} from "../../../../../src/platform/contracts/localGamePolicy";
import {WebPlatformEntry} from "../WebPlatformEntry";

const mockHost = jest.fn<(props: Parameters<typeof PlayHostApp>[0]) => void>();
jest.mock("../../../../../src/app/components/PlayHostApp", () => ({PlayHostApp: (props: Parameters<typeof PlayHostApp>[0]) => {
  mockHost(props); return null;
}}));

const sdk: YouTubeSdkPort = {
  inPlayablesEnvironment: false, firstFrameReady() {}, gameReady() {},
  loadData: async () => "", saveData: async () => {}, getLanguage: async () => "en", isAudioEnabled: () => true,
  onAudioEnabledChange: () => () => {}, onPause: () => () => {}, onResume: () => () => {}, logError() {}, logWarning() {},
};
const descriptors = new Map<string, PropertyDescriptor | undefined>();
beforeEach(() => {
  mockHost.mockClear();
  for (const [key, value] of Object.entries({navigator: {language: "en"}, location: {origin: "https://example.invalid"}, __WEB_ONLINE_CONFIG__: {status: "disabled"}})) {
    descriptors.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, {value, configurable: true});
  }
});
afterEach(() => {
  for (const [key, value] of descriptors) {
    if (value) Object.defineProperty(globalThis, key, value);
    else Reflect.deleteProperty(globalThis, key);
  }
  descriptors.clear();
});

it("forwards the guest result hook and target pause through the real full-game composition", async () => {
  const request = jest.fn(async () => {});
  const lifecycle = {onPause: () => () => {}, onResume: () => () => {}};
  renderToStaticMarkup(<WebPlatformEntry sdk={sdk} beforeResultContinue={request} lifecycle={lifecycle} externalInteractionBlocked />);
  expect(mockHost).toHaveBeenCalledTimes(1);
  const props = mockHost.mock.calls[0]![0];
  expect(props.beforeResultContinue).toEqual(expect.any(Function));
  expect(props.session.externalInteractionBlocked).toBe(true);
  expect(props.session.platformCapabilities?.lifecycle).toBe(lifecycle);
  expect(props.session.platformCapabilities?.matchmaking).toBeUndefined();
  // The real guest wrapper still rejects an unsaved state even when the UI owns a hook.
  await props.beforeResultContinue!();
  expect(request).not.toHaveBeenCalled();
});

it("keeps the full guest game ad-free when no approved target callback exists", () => {
  renderToStaticMarkup(<WebPlatformEntry sdk={sdk} />);
  const props = mockHost.mock.calls[0]![0];
  expect(props.beforeResultContinue).toBeUndefined();
  expect(props.session.externalInteractionBlocked).toBe(false);
});
