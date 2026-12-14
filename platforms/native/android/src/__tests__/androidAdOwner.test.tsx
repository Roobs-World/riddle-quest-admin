import {afterEach, beforeEach, describe, expect, it, jest} from "@jest/globals";
import {act, renderHook, waitFor} from "@testing-library/react-native";
import {AppState, type AppStateStatus} from "react-native";
import type {AndroidCommerce, RestoreOutcome} from "../billing/androidCommerce";
import type {AndroidAdController} from "../ads/androidAdController";
import {useAndroidAdOwner} from "../ads/useAndroidAdOwner";

const ready: RestoreOutcome = {coinsAwarded: 0, failedPurchases: 0, activeSkus: [], newCoins: 300};
function fixture(restore: () => Promise<RestoreOutcome>) {
  const bind = jest.fn(async (_uid: string | null) => {});
  const ads: AndroidAdController = {bind, prepare: jest.fn(async () => {}), start: async () => {}, atResult: async () => {}, privacyOptions: async () => {}, closeForRecovery: async () => {}, dispose: () => {},
    getSnapshot: () => ({mode: "test", canRequestAds: true, rewardedAvailable: false, privacyOptionsRequired: false, presenting: false, recoveryRequired: false}), subscribe: () => () => {}, rewardedOffered: () => false, prepareRewarded: async () => {}, showRewarded: async () => ({outcome: "unavailable" as const, nonce: null})};
  const commerce: AndroidCommerce = {restore, checkout: async () => ({kind: "cancelled"}), syncSubscriptions: async () => ({verified: true, activeSkus: [], premiumCoinsAwarded: 0, newCoins: 300})};
  return {ads, commerce, bind};
}
let foreground: (state: AppStateStatus) => void = () => {};
beforeEach(() => {
  AppState.currentState = "active";
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {foreground = listener; return {remove: () => {}};});
});
afterEach(() => {jest.restoreAllMocks();});
describe("native ad ownership follows successful purchase recovery", () => {
  it.each([async () => {throw new Error("unverified");}, async () => ({...ready, failedPurchases: 1}), async () => ({...ready, activeSkus: ["premium"]})])("leaves unknown or paid recovery ineligible", async restore => {
    const f = fixture(restore); await renderHook(() => useAndroidAdOwner(f.ads, "A", f.commerce, null));
    expect(f.bind).toHaveBeenCalledWith(null); expect(f.bind).not.toHaveBeenCalledWith("A");
  });
  it("waits for restore and rejects a previous account response", async () => {
    let settle!: (value: RestoreOutcome) => void;
    const f = fixture(() => new Promise(resolve => {settle = resolve;}));
    const view = await renderHook<void, {uid: string | null}>(({uid}) => useAndroidAdOwner(f.ads, uid, f.commerce, null), {initialProps: {uid: "A"}});
    expect(f.bind).not.toHaveBeenCalledWith("A"); await view.rerender({uid: null}); await act(async () => settle(ready)); expect(f.bind).not.toHaveBeenCalledWith("A");
  });
  it("invalidates synchronously on background and requires fresh restore on return", async () => {
    const restore = jest.fn(async () => ready); const f = fixture(restore); await renderHook(() => useAndroidAdOwner(f.ads, "A", f.commerce, null));
    await waitFor(() => expect(f.bind).toHaveBeenLastCalledWith("A"));
    await act(async () => {AppState.currentState = "background"; foreground("background");}); expect(f.bind).toHaveBeenLastCalledWith(null);
    await act(async () => {AppState.currentState = "active"; foreground("active");}); expect(restore).toHaveBeenCalledTimes(2); expect(f.bind).toHaveBeenLastCalledWith("A");
  });
  it("reconciles a same-UID new auth epoch without retaining old admission", async () => {
    const f = fixture(async () => ready); const view = await renderHook<void, {epoch: number}>(({epoch}) => useAndroidAdOwner(f.ads, "A", f.commerce, null, epoch), {initialProps: {epoch: 1}});
    await waitFor(() => expect(f.bind).toHaveBeenLastCalledWith("A")); f.bind.mockClear(); await view.rerender({epoch: 2});
    expect(f.bind.mock.calls[0]).toEqual([null]); await waitFor(() => expect(f.bind).toHaveBeenLastCalledWith("A"));
  });
});
