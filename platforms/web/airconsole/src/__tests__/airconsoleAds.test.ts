import {afterEach, beforeEach, describe, expect, it, jest} from "@jest/globals";
import type {AirConsoleApi} from "../airconsoleApi";
import {createAirConsoleAds} from "../airconsoleAds";
import {createScreenRuntime, type ScreenRuntime} from "../airconsoleScreen";

const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
const nonce = "12345678-1234-1234-1234-123456789abc";
let screen: ScreenRuntime | undefined;

function fakeApi() {
  return {
    getControllerDeviceIds: jest.fn(() => [4]),
    getMasterControllerDeviceId: jest.fn((): number | undefined => 4),
    getDeviceId: jest.fn(() => 0),
    getUID: jest.fn(() => "A"),
    getLanguage: () => "en",
    message: jest.fn<(device: number, data: unknown) => void>(),
    requestPersistentData: jest.fn<(uids: string[]) => void>(),
    storePersistentData: jest.fn<(key: string, value: unknown, uid: string) => void>(),
    showAd: jest.fn<() => void>(),
    setCustomDeviceState() {},
    destroy: jest.fn<() => void>(),
  } satisfies AirConsoleApi;
}

function coordinator() {
  const api = fakeApi();
  const options = {canRequest: jest.fn(() => true), setPaused: jest.fn<(paused: boolean) => void>(), onFatal: jest.fn<() => void>()};
  return {api, options, ads: createAirConsoleAds(api, options)};
}

function pairedScreen() {
  const api: AirConsoleApi & ReturnType<typeof fakeApi> = fakeApi();
  Object.defineProperty(window, "AirConsole", {value: function () {return api;}});
  const documentEvents = new EventTarget();
  const fakeDocument = {hidden: false, addEventListener: documentEvents.addEventListener.bind(documentEvents), removeEventListener: documentEvents.removeEventListener.bind(documentEvents), getElementById: () => null};
  Object.defineProperty(globalThis, "document", {configurable: true, value: fakeDocument});
  screen = createScreenRuntime();
  api.onReady?.("code");
  api.onMessage?.(4, {rq: 1, kind: "hello", nonce});
  expect(screen.getSnapshot().paused).toBe(false);
  return {api, runtime: screen, fakeDocument, documentEvents};
}

beforeEach(() => {
  jest.useFakeTimers();
  Object.defineProperty(globalThis, "window", {configurable: true, value: {
    setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval,
  }});
});

afterEach(() => {
  screen?.dispose();
  screen = undefined;
  jest.clearAllTimers();
  jest.useRealTimers();
  for (const [key, descriptor] of [["window", originalWindow], ["document", originalDocument]] as const) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
});

describe("AirConsole native saved-round breaks", () => {
  it.each([true, false])("waits for the real completion callback, including no-fill=%s", async shown => {
    const {api, options, ads} = coordinator();
    const finished = jest.fn();
    const request = ads.request(() => true).then(finished);
    expect(options.setPaused).toHaveBeenLastCalledWith(true);
    expect(api.showAd).toHaveBeenCalledTimes(1);
    expect(finished).not.toHaveBeenCalled();
    await expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-unavailable");
    expect(api.showAd).toHaveBeenCalledTimes(1);
    if (shown) ads.shown();
    ads.completed(shown);
    await request;
    expect(finished).toHaveBeenCalledTimes(1);
    expect(options.setPaused).toHaveBeenLastCalledWith(false);
    expect(options.onFatal).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("does not request a break from a controller, retired owner or unavailable game", async () => {
    const {api, options, ads} = coordinator();
    await expect(ads.request(() => false)).rejects.toThrow("airconsole-ad-unavailable");
    options.canRequest.mockReturnValue(false);
    await expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-unavailable");
    options.canRequest.mockReturnValue(true);
    api.getDeviceId.mockReturnValue(4);
    await expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-unavailable");
    expect(api.showAd).not.toHaveBeenCalled();
    expect(options.setPaused).not.toHaveBeenCalled();
  });

  it("fails closed after a missing start response and never treats a late callback as a later break", async () => {
    const {api, options, ads} = coordinator();
    const rejected = expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-response-timeout");
    jest.advanceTimersByTime(60_000);
    await rejected;
    expect(options.onFatal).toHaveBeenCalledTimes(1);
    ads.completed(false);
    await expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-unavailable");
    expect(api.showAd).toHaveBeenCalledTimes(1);
    expect(options.setPaused).toHaveBeenLastCalledWith(true);
  });

  it("never times out an actually shown promotion into a fabricated completion", async () => {
    const {options, ads} = coordinator();
    const finished = jest.fn();
    const request = ads.request(() => true).then(finished);
    ads.shown();
    jest.advanceTimersByTime(15 * 60_000);
    expect(finished).not.toHaveBeenCalled();
    expect(options.onFatal).not.toHaveBeenCalled();
    expect(options.setPaused).toHaveBeenLastCalledWith(true);
    ads.completed(true);
    await request;
  });

  it("keeps an unsolicited native Hero promotion paused until the provider completes it", async () => {
    const {api, options, ads} = coordinator();
    ads.shown();
    await expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-unavailable");
    expect(api.showAd).not.toHaveBeenCalled();
    expect(options.setPaused).toHaveBeenLastCalledWith(true);
    ads.completed(true);
    expect(options.setPaused).toHaveBeenLastCalledWith(false);
  });

  it("retires an ambiguous throwing request before rejecting it", async () => {
    const {api, options, ads} = coordinator();
    api.showAd.mockImplementationOnce(() => {throw new Error("native send failed");});
    await expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-send-failed");
    expect(options.onFatal).toHaveBeenCalledTimes(1);
    expect(options.setPaused).toHaveBeenLastCalledWith(true);
    ads.completed(false);
    await expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-unavailable");
    expect(api.showAd).toHaveBeenCalledTimes(1);
  });

  it("rejects a retired owner's continuation and disposes a pending request without later publication", async () => {
    const {options, ads} = coordinator();
    let owned = true;
    const rejected = expect(ads.request(() => owned)).rejects.toThrow("airconsole-ad-owner-changed");
    owned = false;
    ads.completed(false);
    await rejected;
    const disposal = expect(ads.request(() => true)).rejects.toThrow("airconsole-ad-disposed");
    ads.dispose();
    await disposal;
    const publications = options.setPaused.mock.calls.length;
    ads.shown();
    ads.completed(true);
    expect(options.setPaused).toHaveBeenCalledTimes(publications);
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe("AirConsole screen native-break consumer", () => {
  it("starts from the current owner's saved-round callback and restores audio only after native pause also ends", async () => {
    const {api, runtime} = pairedScreen();
    const owner = runtime.getSnapshot().owner!;
    const audio = jest.fn<(enabled: boolean) => void>();
    owner.sdk.onAudioEnabledChange(audio);
    const request = owner.requestBreak();
    expect(api.showAd).toHaveBeenCalledTimes(1);
    expect(runtime.getSnapshot().paused).toBe(true);
    expect(audio).toHaveBeenLastCalledWith(false);
    api.onAdShow?.();
    api.onPause?.();
    api.onAdComplete?.(true);
    await request;
    expect(runtime.getSnapshot().paused).toBe(true);
    expect(audio).toHaveBeenLastCalledWith(false);
    api.onResume?.();
    expect(runtime.getSnapshot().paused).toBe(false);
    expect(audio).toHaveBeenLastCalledWith(true);
  });

  it("does not let ad completion release hidden-screen or disconnected-controller gates", async () => {
    const {api, runtime, fakeDocument, documentEvents} = pairedScreen();
    const request = runtime.getSnapshot().owner!.requestBreak();
    fakeDocument.hidden = true;
    documentEvents.dispatchEvent(new Event("visibilitychange"));
    api.getControllerDeviceIds.mockReturnValue([]);
    api.onDisconnect?.(4);
    api.onAdComplete?.(false);
    await request;
    expect(runtime.getSnapshot().paused).toBe(true);
    fakeDocument.hidden = false;
    documentEvents.dispatchEvent(new Event("visibilitychange"));
    expect(runtime.getSnapshot().paused).toBe(true);
    api.getControllerDeviceIds.mockReturnValue([4]);
    api.onConnect?.(4);
    expect(runtime.getSnapshot().paused).toBe(true);
    api.onMessage?.(4, {rq: 1, kind: "hello", nonce});
    expect(runtime.getSnapshot().paused).toBe(false);
  });

  it("keeps input blocked while the phone is hidden even after a no-fill completion", async () => {
    const {api, runtime} = pairedScreen();
    const request = runtime.getSnapshot().owner!.requestBreak();
    api.onMessage?.(4, {rq: 1, kind: "heartbeat", nonce, sequence: 1, visible: false});
    api.onAdComplete?.(false);
    await request;
    expect(runtime.getSnapshot().paused).toBe(true);
    api.onMessage?.(4, {rq: 1, kind: "heartbeat", nonce, sequence: 2, visible: true});
    expect(runtime.getSnapshot().paused).toBe(false);
  });

  it("does not admit an old A owner after A→B→A, or clear a fatal ad transport on that handoff", async () => {
    const {api, runtime} = pairedScreen();
    const oldA = runtime.getSnapshot().owner!;
    const rejected = expect(oldA.requestBreak()).rejects.toThrow("airconsole-ad-response-timeout");
    jest.advanceTimersByTime(60_000);
    await rejected;
    expect(runtime.getSnapshot().failed).toBe(true);
    api.getUID.mockReturnValue("B");
    api.onDeviceStateChange?.(4);
    api.getUID.mockReturnValue("A");
    api.onDeviceStateChange?.(4);
    api.onMessage?.(4, {rq: 1, kind: "heartbeat", nonce, sequence: 1, visible: true});
    expect(runtime.getSnapshot().failed).toBe(true);
    expect(runtime.getSnapshot().paused).toBe(true);
    await expect(oldA.requestBreak()).rejects.toThrow("airconsole-ad-unavailable");
    api.onAdComplete?.(false);
    expect(runtime.getSnapshot().paused).toBe(true);
    expect(api.showAd).toHaveBeenCalledTimes(1);
  });

  it("rejects old A after a nonfatal A→B→A handoff while admitting the current A lifetime", async () => {
    const {api, runtime} = pairedScreen();
    const oldA = runtime.getSnapshot().owner!;
    const oldCompletion = expect(oldA.requestBreak()).rejects.toThrow("airconsole-ad-owner-changed");
    api.getUID.mockReturnValue("B");
    api.onDeviceStateChange?.(4);
    api.getUID.mockReturnValue("A");
    api.onDeviceStateChange?.(4);
    const newA = runtime.getSnapshot().owner!;
    expect(newA).not.toBe(oldA);
    api.onAdComplete?.(false);
    await oldCompletion;
    expect(runtime.getSnapshot().failed).toBe(false);
    expect(runtime.getSnapshot().paused).toBe(false);
    await expect(oldA.requestBreak()).rejects.toThrow("airconsole-ad-unavailable");
    expect(api.showAd).toHaveBeenCalledTimes(1);
    const currentCompletion = newA.requestBreak();
    expect(api.showAd).toHaveBeenCalledTimes(2);
    api.onAdComplete?.(false);
    await currentCompletion;
  });

  it("rechecks native master admission before a physical screen can request a break", async () => {
    const {api, runtime} = pairedScreen();
    api.getMasterControllerDeviceId.mockReturnValue(9);
    await expect(runtime.getSnapshot().owner!.requestBreak()).rejects.toThrow("airconsole-ad-unavailable");
    expect(api.showAd).not.toHaveBeenCalled();
    expect(runtime.getSnapshot().paused).toBe(true);
  });
});
