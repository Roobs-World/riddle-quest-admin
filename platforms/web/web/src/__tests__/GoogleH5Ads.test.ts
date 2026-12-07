import {afterEach, beforeEach, describe, expect, it, jest} from "@jest/globals";
import {createGoogleH5Ads, REWARDED_SUPPRESSION_MS} from "../GoogleH5Ads";

type Consent = {listenerId?: number; cmpStatus?: string; eventStatus?: string; vendor?: {consents: Record<number, boolean>}; purpose?: {consents: Record<number, boolean>}};
type Placement = {type: string; name: string; beforeAd(): void; afterAd(): void; adBreakDone(): void; beforeReward?(show: () => void): void; adViewed?(): void; adDismissed?(): void};
type Configuration = {sound?: string; onReady?: () => void};
const origin = "https://game.example";
const config = {status: "approved" as const, siteOrigin: origin, publisherId: "ca-pub-0000000000000000"};
const allowed = (): Consent => ({listenerId: 4, cmpStatus: "loaded", eventStatus: "tcloaded", vendor: {consents: {755: true}}, purpose: {consents: Object.fromEntries([1, 2, 3, 4, 7, 9, 10].map(key => [key, true]))}});
let browser: {__tcfapi?: (...args: unknown[]) => void; adsbygoogle?: (Configuration | Placement)[]; adBreak?: (placement: Placement) => void; adConfig?: (config: Configuration) => void; setTimeout: typeof setTimeout; clearTimeout: typeof clearTimeout};
let receive: (data: Consent, success: boolean) => void;
let scripts: {src: string; dataset: Record<string, string>; onerror?: () => void}[];
let removed: unknown[];
let paused: boolean;
let audible: boolean;
let failed: boolean;
let setAdActive: ReturnType<typeof jest.fn<(value: boolean) => void>>;
const originals = new Map<string, PropertyDescriptor | undefined>();
const replace = (key: string, value: unknown) => {if (!originals.has(key)) originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, {value, configurable: true});};

beforeEach(() => {
  jest.useFakeTimers();
  scripts = []; removed = []; paused = false; audible = false; failed = false;
  setAdActive = jest.fn((value: boolean) => {paused = value;});
  browser = {setTimeout, clearTimeout, __tcfapi: (...args) => {
    if (args[0] === "addEventListener") receive = args[2] as typeof receive;
    else removed.push(args[3]);
  }};
  replace("window", browser);
  replace("location", {origin});
  replace("document", {createElement: () => ({dataset: {}}), head: {append: (script: typeof scripts[number]) => scripts.push(script)}});
});
afterEach(() => {jest.useRealTimers(); for (const [key, value] of originals) {if (value) Object.defineProperty(globalThis, key, value); else Reflect.deleteProperty(globalThis, key);} originals.clear();});
const start = () => createGoogleH5Ads(config, {isPaused: () => paused, setAdActive, isAudioEnabled: () => audible, onAdFailure: () => {failed = true;}});
const ready = () => {receive(allowed(), true); (browser.adsbygoogle?.[0] as Configuration).onReady?.();};
const placement = () => browser.adsbygoogle?.find(value => "beforeAd" in value) as Placement;

describe("Google H5 saved-result breaks", () => {
  it("makes no Google request before explicit complete consent and readiness", async () => {
    const ads = start();
    await ads.beforeResultContinue();
    receive({...allowed(), vendor: {consents: {755: false}}}, true);
    await ads.beforeResultContinue();
    expect(scripts).toHaveLength(0);
    receive(allowed(), false);
    expect(scripts).toHaveLength(0);
    receive(allowed(), true);
    expect(scripts).toHaveLength(1);
    await ads.beforeResultContinue();
    expect(placement()).toBeUndefined();
    expect(setAdActive).not.toHaveBeenCalled();
  });
  it("requests next-level ads once, pauses synchronously and shares pending continuation", async () => {
    const ads = start(); ready();
    const result = ads.beforeResultContinue();
    expect(paused).toBe(true);
    expect(ads.beforeResultContinue()).toBe(result);
    const ad = placement();
    expect(ad.type).toBe("next"); expect(ad.name).toBe("round-complete-next");
    ad.beforeAd(); ad.afterAd(); ad.adBreakDone();
    await result;
    expect(paused).toBe(false);
    const calls = setAdActive.mock.calls.length;
    ad.beforeAd(); ad.adBreakDone();
    expect(setAdActive).toHaveBeenCalledTimes(calls);
  });
  it("continues on no-fill without requiring beforeAd or afterAd", async () => {
    const ads = start(); ready();
    const result = ads.beforeResultContinue();
    placement().adBreakDone(); await result;
    expect(paused).toBe(false);
  });
  it("continues after an SDK error before presentation", async () => {
    const ads = start(); ready();
    browser.adConfig = () => {throw new Error("unavailable");};
    await ads.beforeResultContinue();
    expect(paused).toBe(false);
  });
  it("does not fake dismissal when the SDK throws after the ad starts", async () => {
    const ads = start(); ready(); let actual!: Placement;
    browser.adBreak = value => {actual = value; value.beforeAd(); throw new Error("after opening");};
    const result = ads.beforeResultContinue();
    expect(paused).toBe(true); expect(failed).toBe(true);
    actual.afterAd(); actual.adBreakDone(); await result;
    expect(paused).toBe(false);
  });
  it("retires after ambiguous provider failure and honors its late real callbacks", async () => {
    const ads = start(); ready(); let actual!: Placement;
    browser.adBreak = value => {actual = value; throw new Error("scheduled then failed");};
    const result = ads.beforeResultContinue(); expect(failed).toBe(true); expect(paused).toBe(true);
    actual.beforeAd(); expect(paused).toBe(true);
    actual.adBreakDone(); await result; expect(paused).toBe(false);
  });
  it("reports current game audio before applying the temporary ad pause", async () => {
    const ads = start(); ready(); audible = true;
    const result = ads.beforeResultContinue();
    expect((browser.adsbygoogle?.[1] as Configuration).sound).toBe("on");
    placement().adBreakDone(); await result;
  });
  it("suppresses new placements after consent withdrawal", async () => {
    const ads = start(); ready();
    receive({...allowed(), purpose: {consents: {1: false}}}, true);
    await ads.beforeResultContinue();
    expect(placement()).toBeUndefined();
    expect(setAdActive).not.toHaveBeenCalled();
  });
  it("never initializes on another origin", async () => {
    replace("location", {origin: "https://unapproved.example"});
    const ads = start(); await ads.beforeResultContinue();
    expect(scripts).toHaveLength(0); expect(jest.getTimerCount()).toBe(0);
  });
  it("leaves the game usable when the script fails or the game is paused", async () => {
    const ads = start(); ready(); paused = true;
    await ads.beforeResultContinue(); expect(placement()).toBeUndefined();
    paused = false; scripts[0].onerror?.();
    await ads.beforeResultContinue(); expect(placement()).toBeUndefined();
  });
  it("unsubscribes consent and rejects late readiness or consent after disposal", async () => {
    const ads = start(); ready(); ads.dispose();
    expect(removed).toEqual([4]);
    receive(allowed(), true);
    (browser.adsbygoogle?.[0] as Configuration).onReady?.();
    await ads.beforeResultContinue(); expect(placement()).toBeUndefined();
  });
  it("disposal cancels CMP discovery retries without starting the SDK", () => {
    delete browser.__tcfapi;
    const ads = start(); expect(jest.getTimerCount()).toBe(1);
    ads.dispose(); jest.runAllTimers();
    expect(jest.getTimerCount()).toBe(0); expect(scripts).toHaveLength(0);
  });
  it("retired adapters retain visible-ad pause until a real completion", async () => {
    const ads = start(); ready(); const result = ads.beforeResultContinue(); const ad = placement();
    ad.beforeAd(); ads.dispose(); expect(paused).toBe(true);
    ad.adBreakDone(); await result; expect(paused).toBe(false);
    await ads.beforeResultContinue(); expect(browser.adsbygoogle?.filter(value => "beforeAd" in value)).toHaveLength(1);
  });
});

describe("Google H5 player-requested reward break", () => {
  const rewardPlacement = () => browser.adsbygoogle?.find(value => "beforeReward" in value) as Placement;
  it("shows the video only after Google offers it and earns only on adViewed", async () => {
    const ads = start(); ready();
    const result = ads.requestRewardedContinue();
    expect(paused).toBe(true);
    const ad = rewardPlacement();
    expect(ad.type).toBe("reward"); expect(ad.name).toBe("attempt-continue-reward");
    const show = jest.fn();
    ad.beforeReward!(show); expect(show).toHaveBeenCalledTimes(1);
    ad.beforeAd(); ad.adViewed!(); ad.afterAd(); ad.adBreakDone();
    await expect(result).resolves.toBe("earned");
    expect(paused).toBe(false);
  });
  it("grants nothing when the player closes the video early", async () => {
    const ads = start(); ready();
    const result = ads.requestRewardedContinue(); const ad = rewardPlacement();
    ad.beforeReward!(() => undefined); ad.adDismissed!(); ad.adBreakDone();
    await expect(result).resolves.toBe("dismissed");
  });
  it("reports unavailable on no-fill, before consent and while another break runs", async () => {
    const before = start();
    await expect(before.requestRewardedContinue()).resolves.toBe("unavailable");
    ready();
    const result = before.requestRewardedContinue();
    await expect(before.requestRewardedContinue()).resolves.toBe("unavailable");
    rewardPlacement().adBreakDone();
    await expect(result).resolves.toBe("unavailable");
  });
  it("suppresses result-screen breaks for 90 seconds after a reward video", async () => {
    const ads = start(); ready();
    const result = ads.requestRewardedContinue(); const ad = rewardPlacement();
    ad.beforeReward!(() => undefined); ad.adViewed!(); ad.adBreakDone(); await result;
    await ads.beforeResultContinue(); expect(placement()).toBe(ad);
    jest.advanceTimersByTime(REWARDED_SUPPRESSION_MS);
    const next = ads.beforeResultContinue();
    const nextBreak = browser.adsbygoogle?.filter(value => "beforeAd" in value).at(-1) as Placement;
    expect(nextBreak.type).toBe("next"); nextBreak.adBreakDone(); await next;
  });
});
