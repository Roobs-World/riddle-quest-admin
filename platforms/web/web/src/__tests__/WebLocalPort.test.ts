import {afterEach, beforeEach, describe, expect, it, jest} from "@jest/globals";
import {createWebLocalPort} from "../WebLocalPort";
let doc: EventTarget & {visibilityState: string; hasFocus(): boolean};
let browser: EventTarget;
let focused: boolean;
const originals = new Map<string, PropertyDescriptor | undefined>();
const replace = (key: string, value: unknown) => {originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, {value, configurable: true});};
beforeEach(() => {focused = true; doc = Object.assign(new EventTarget(), {visibilityState: "visible", hasFocus: () => focused}); browser = new EventTarget(); replace("document", doc); replace("window", browser);});
afterEach(() => {for (const [key, value] of originals) {if (value) Object.defineProperty(globalThis, key, value); else Reflect.deleteProperty(globalThis, key);} originals.clear();});
describe("web lifecycle", () => {
  it("commits the pause before setAdActive returns and makes audio available again after closure", () => {
    const commit = jest.fn((fn: () => void) => fn()); const local = createWebLocalPort(commit); const observed: boolean[] = [];
    local.subscribe(() => observed.push(local.isPaused()));
    local.setAdActive(true); expect(observed).toEqual([true]); expect(local.sdk.isAudioEnabled()).toBe(false);
    local.setAdActive(false); expect(observed).toEqual([true, false]); expect(local.sdk.isAudioEnabled()).toBe(true); expect(commit).toHaveBeenCalledTimes(2);
    local.dispose();
  });
  it("focus and visibility cannot release an active ad", () => {
    const local = createWebLocalPort(); local.setAdActive(true);
    browser.dispatchEvent(new Event("blur")); browser.dispatchEvent(new Event("focus"));
    doc.visibilityState = "hidden"; doc.dispatchEvent(new Event("visibilitychange"));
    doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange"));
    expect(local.isPaused()).toBe(true); local.dispose();
  });
  it("ad completion does not resume a hidden or blurred game", () => {
    const local = createWebLocalPort(); local.setAdActive(true);
    browser.dispatchEvent(new Event("blur")); doc.visibilityState = "hidden";
    local.setAdActive(false); expect(local.isPaused()).toBe(true);
    browser.dispatchEvent(new Event("focus")); expect(local.isPaused()).toBe(true);
    doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange")); expect(local.isPaused()).toBe(false); local.dispose();
  });
  it("bfcache restores current browser focus while preserving ad ownership", () => {
    const local = createWebLocalPort(); local.setAdActive(true);
    browser.dispatchEvent(new Event("pagehide")); focused = true; browser.dispatchEvent(new Event("pageshow"));
    expect(local.isPaused()).toBe(true); local.setAdActive(false); expect(local.isPaused()).toBe(false); local.dispose();
  });
  it("keeps fatal recovery sticky after late ad completion and browser resume", () => {
    const local = createWebLocalPort(); local.setAdActive(true); local.onAdFailure();
    expect(local.needsReload()).toBe(true); expect(local.isPaused()).toBe(true);
    local.setAdActive(false); browser.dispatchEvent(new Event("focus")); doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange"));
    expect(local.needsReload()).toBe(true); expect(local.isPaused()).toBe(true); expect(local.sdk.isAudioEnabled()).toBe(false); local.dispose();
  });
  it("retires subscriptions and browser listeners", () => {
    const local = createWebLocalPort(); const changed = jest.fn(); local.subscribe(changed);
    local.dispose(); browser.dispatchEvent(new Event("blur")); doc.dispatchEvent(new Event("visibilitychange")); local.setAdActive(true);
    expect(changed).not.toHaveBeenCalled(); expect(local.isPaused()).toBe(true);
  });
});
