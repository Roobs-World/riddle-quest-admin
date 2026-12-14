import {afterEach, describe, expect, it, jest} from "@jest/globals";
import {createAndroidAdController} from "../ads/androidAdController";
import {permitsInterstitial, type NativeAds, type NativeAdState} from "../ads/adContracts";
import {createPresentationGate} from "../ads/presentationGate";
import {createAndroidSdkPort, type AndroidLifecycle} from "../androidSdkPort";
import type {AppStateStatus} from "react-native";

const deferred = <T,>() => {let resolve!: (value: T) => void; const promise = new Promise<T>(r => {resolve = r;}); return {promise, resolve};};
const state: NativeAdState = {mode: "test", canRequestAds: true, rewardedAvailable: true, privacyOptionsRequired: true, presenting: false, recoveryRequired: false};
const doc = (uid = "A") => ({userId: uid, androidProvider: "anonymous", hasPurchasedApp: false, hasActiveSubscription: false});
function setup() {
  let uid: string | null = "A", active = true;
  let emit: (value: NativeAdState) => void = () => {};
  const native: NativeAds = {
    closeForRecovery: jest.fn(async () => {}), getState: jest.fn(async () => state), gatherConsent: jest.fn(async () => state), showPrivacyOptions: jest.fn(async () => state),
    setOwner: jest.fn(async () => {}), preload: jest.fn(async () => true), show: jest.fn(async () => "dismissed" as const),
    preloadRewarded: jest.fn(async () => true), showRewarded: jest.fn(async () => ({outcome: "earned" as const, nonce: "rv-0123456789abcdef0123456789abcdef"})),
    subscribe: listener => {emit = listener; return () => {};},
  };
  const read = jest.fn<() => Promise<Record<string, unknown> | null>>(async () => doc());
  const presentation = jest.fn<(showing: boolean) => void>();
  const ads = createAndroidAdController({native, currentUid: () => uid, loadUserDocument: read, foreground: () => active, onPresentation: presentation});
  return {ads, native, read, emit: (next: NativeAdState) => emit(next), presentation, setUid: (value: string | null) => {uid = value;}, foreground: (value: boolean) => {active = value;}};
}
afterEach(() => {jest.useRealTimers();});
describe("Android interstitial account admission", () => {
  it.each([null, {}, {...doc(), hasPurchasedApp: true}, {...doc(), hasActiveSubscription: true}, {...doc(), hasActiveSubscription: undefined}, {...doc(), androidProvider: "facebook.com"}, doc("B")])("suppresses unknown, paid, Premium and foreign document %p", document => {
    expect(permitsInterstitial(document, "A")).toBe(false);
  });
  it("admits only explicit server-owned native non-purchaser/non-Premium state", () => {expect(permitsInterstitial(doc(), "A")).toBe(true);});
  it("preloads after admission and re-reads entitlement at the saved result boundary", async () => {
    const f = setup(); await f.ads.start(); await f.ads.bind("A"); await f.ads.prepare();
    expect(f.native.preload).toHaveBeenCalledTimes(1);
    await f.ads.atResult(); expect(f.read).toHaveBeenCalledTimes(2); expect(f.native.show).toHaveBeenCalledTimes(1);
    f.ads.dispose();
  });
  it("does not request or show with disabled mode or refused consent", async () => {
    const f = setup(); await f.ads.start(); f.emit({...state, canRequestAds: false}); await f.ads.bind("A"); await f.ads.prepare(); await f.ads.atResult();
    expect(f.native.preload).not.toHaveBeenCalled(); expect(f.native.show).not.toHaveBeenCalled();
    f.emit({...state, mode: "disabled"}); await f.ads.prepare(); expect(f.native.preload).not.toHaveBeenCalled(); f.ads.dispose();
  });
  it("discards an A→B→A pending entitlement response and uses a new native owner token", async () => {
    const f = setup(); await f.ads.start(); await f.ads.bind("A"); await f.ads.prepare();
    const old = deferred<Record<string, unknown>>(); f.read.mockImplementationOnce(() => old.promise);
    const attempt = f.ads.atResult(); await f.ads.bind(null); f.setUid("B"); await f.ads.bind("B"); f.setUid("A"); await f.ads.bind("A");
    old.resolve(doc()); await attempt; expect(f.native.show).not.toHaveBeenCalled();
    const tokens = (f.native.setOwner as jest.Mock).mock.calls.map(call => call[0]).filter(Boolean); expect(new Set(tokens).size).toBe(tokens.length);
    await f.ads.atResult(); expect(f.native.show).toHaveBeenCalledTimes(1); f.ads.dispose();
  });
  it("rejects an identity replacement before React effects reconcile", async () => {
    const f = setup(); await f.ads.start(); await f.ads.bind("A"); await f.ads.prepare(); f.setUid("B"); await f.ads.atResult(); expect(f.native.show).not.toHaveBeenCalled(); f.ads.dispose();
  });
  it("suppresses a purchased profile discovered after preload", async () => {
    const f = setup(); await f.ads.start(); await f.ads.bind("A"); await f.ads.prepare(); f.read.mockResolvedValue({...doc(), hasPurchasedApp: true});
    await f.ads.atResult(); expect(f.native.show).not.toHaveBeenCalled(); f.ads.dispose();
  });
  it("bounds an unavailable account read and never treats timeout as permission", async () => {
    jest.useFakeTimers(); const f = setup(); await f.ads.start(); await f.ads.bind("A"); await f.ads.prepare(); f.read.mockImplementation(() => new Promise(() => {}));
    const attempt = f.ads.atResult(); await jest.advanceTimersByTimeAsync(1500); await attempt; expect(f.native.show).not.toHaveBeenCalled(); f.ads.dispose();
  });
  it("coalesces result clicks, accepts no-fill/error, and does not synthesize native dismissal", async () => {
    const f = setup(); await f.ads.start(); await f.ads.bind("A"); await f.ads.prepare();
    const shown = deferred<"dismissed">(); (f.native.show as jest.MockedFunction<NativeAds["show"]>).mockImplementationOnce(() => shown.promise);
    const attempt = f.ads.atResult(); await Promise.resolve(); await Promise.resolve(); await f.ads.atResult();
    expect(f.native.show).toHaveBeenCalledTimes(1); f.emit({...state, presenting: true}); expect(f.presentation).toHaveBeenLastCalledWith(true);
    f.foreground(false); f.emit({...state, presenting: false}); shown.resolve("dismissed"); await attempt;
    await f.ads.atResult(); expect(f.native.show).toHaveBeenCalledTimes(1);
    f.foreground(true); (f.native.show as jest.MockedFunction<NativeAds["show"]>).mockRejectedValueOnce(new Error("no fill")); await expect(f.ads.atResult()).resolves.toBeUndefined(); f.ads.dispose();
  });
  it("opens privacy options only when required and foregrounded", async () => {
    const f = setup(); await f.ads.start(); f.foreground(false); await f.ads.privacyOptions(); expect(f.native.showPrivacyOptions).not.toHaveBeenCalled();
    f.foreground(true); await f.ads.privacyOptions(); expect(f.native.showPrivacyOptions).toHaveBeenCalledTimes(1); f.ads.dispose(); await f.ads.privacyOptions(); expect(f.native.showPrivacyOptions).toHaveBeenCalledTimes(1);
  });
});

it("keeps fullscreen and background pauses independent and publishes actual audio availability", () => {
  const gate = createPresentationGate(); const listeners = new Set<(state: AppStateStatus) => void>();
  const lifecycle: AndroidLifecycle & {currentState: AppStateStatus} = {currentState: "active", addEventListener: (_, listener) => {listeners.add(listener); return {remove: () => listeners.delete(listener)};}};
  const emit = (value: AppStateStatus) => {lifecycle.currentState = value; for (const listener of listeners) listener(value);};
  const sdk = createAndroidSdkPort({presentation: gate, lifecycle}); const events: string[] = [];
  sdk.onAudioEnabledChange(value => events.push(`audio:${value}`)); sdk.onPause(() => events.push("pause")); sdk.onResume(() => events.push("resume"));
  gate.set(true); emit("background"); gate.set(false); expect(sdk.isAudioEnabled()).toBe(false); expect(events).toEqual(["audio:false", "pause"]);
  emit("active"); expect(events).toEqual(["audio:false", "pause", "audio:true", "resume"]);
});
