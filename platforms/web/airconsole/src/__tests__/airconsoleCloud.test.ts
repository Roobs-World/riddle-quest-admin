import {afterEach, beforeEach, describe, expect, it, jest} from "@jest/globals";
import type {AirConsoleApi} from "../airconsoleApi";
import {createAirConsoleCloud} from "../airconsoleCloud";

const progressKey = "riddle-quest-progress-v1";
const timeout = 15_000;
const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");

function fakeApi() {
  return {
    getControllerDeviceIds: () => [1],
    getMasterControllerDeviceId: () => 1,
    getDeviceId: () => 0,
    getUID: () => "A",
    getLanguage: () => "en",
    message() {},
    requestPersistentData: jest.fn<(uids: string[]) => void>(),
    storePersistentData: jest.fn<(key: string, value: unknown, uid: string) => void>(),
    showAd() {},
    setCustomDeviceState() {},
    destroy() {},
  } satisfies AirConsoleApi;
}

function transport(api: AirConsoleApi, uid: string, owns = () => true) {
  const fatal = jest.fn<() => void>();
  return {cloud: createAirConsoleCloud(api, uid, owns, fatal), fatal};
}

async function loadSave(cloud: ReturnType<typeof createAirConsoleCloud>, uid: string, value: string) {
  const loaded = cloud.load();
  cloud.loaded({[uid]: {[progressKey]: value}});
  await expect(loaded).resolves.toBe(value);
}

beforeEach(() => {
  jest.useFakeTimers();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout},
  });
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
  if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
  else Reflect.deleteProperty(globalThis, "window");
});

describe("AirConsole player-owned cloud progress", () => {
  it("cannot overwrite progress before its own successful load, including while another UID responds", async () => {
    const api = fakeApi();
    const {cloud, fatal} = transport(api, "A");
    await expect(cloud.save("new progress")).rejects.toThrow("airconsole-cloud-unavailable");
    const loaded = cloud.load();
    expect(api.requestPersistentData).toHaveBeenCalledWith(["A"]);
    cloud.loaded({B: {[progressKey]: "B progress"}});
    cloud.stored("A");
    await expect(cloud.save("new progress")).rejects.toThrow("airconsole-cloud-unavailable");
    expect(api.storePersistentData).not.toHaveBeenCalled();
    cloud.loaded({A: {[progressKey]: "A progress"}});
    await expect(loaded).resolves.toBe("A progress");
    expect(fatal).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
  });

  it("admits an explicitly empty UID object without writing defaults", async () => {
    const api = fakeApi();
    const {cloud} = transport(api, "A");
    const loaded = cloud.load();
    cloud.loaded({A: {}});
    await expect(loaded).resolves.toBe("");
    expect(api.storePersistentData).not.toHaveBeenCalled();
    const saved = cloud.save("first progress");
    expect(api.storePersistentData).toHaveBeenCalledWith(progressKey, "first progress", "A");
    cloud.stored("A");
    await expect(saved).resolves.toBeUndefined();
  });

  it("commits only the acknowledged owner's value and prevents overlapping writes", async () => {
    const api = fakeApi();
    const {cloud} = transport(api, "A");
    await loadSave(cloud, "A", "old progress");
    const committed = jest.fn();
    const saved = cloud.save("new progress").then(committed);
    cloud.stored("B");
    cloud.loaded({A: {[progressKey]: "unrelated load response"}});
    await expect(cloud.load()).resolves.toBe("old progress");
    expect(committed).not.toHaveBeenCalled();
    await expect(cloud.save("overlapping progress")).rejects.toThrow("airconsole-cloud-unavailable");
    expect(api.storePersistentData).toHaveBeenCalledTimes(1);
    cloud.stored("A");
    await saved;
    expect(committed).toHaveBeenCalledTimes(1);
    await expect(cloud.load()).resolves.toBe("new progress");
    cloud.stored("A");
    expect(committed).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it.each([null, {A: null}, {A: []}, {A: {[progressKey]: 12}}])(
    "preserves invalid cloud data for recovery instead of allowing a default overwrite: %j", async response => {
      const api = fakeApi();
      const {cloud, fatal} = transport(api, "A");
      const rejected = expect(cloud.load()).rejects.toThrow(/airconsole-cloud-invalid/);
      cloud.loaded(response);
      await rejected;
      await expect(cloud.save("defaults")).rejects.toThrow("airconsole-cloud-unavailable");
      expect(api.storePersistentData).not.toHaveBeenCalled();
      expect(fatal).toHaveBeenCalledTimes(1);
      expect(jest.getTimerCount()).toBe(0);
    },
  );

  it("treats a missing UID as unresolved, never as a fresh player's empty save", async () => {
    const api = fakeApi();
    const {cloud, fatal} = transport(api, "A");
    const rejected = expect(cloud.load()).rejects.toThrow("airconsole-cloud-timeout");
    cloud.loaded({});
    jest.advanceTimersByTime(timeout - 1);
    expect(fatal).not.toHaveBeenCalled();
    await expect(cloud.save("defaults")).rejects.toThrow("airconsole-cloud-unavailable");
    jest.advanceTimersByTime(1);
    await rejected;
    expect(fatal).toHaveBeenCalledTimes(1);
    expect(api.storePersistentData).not.toHaveBeenCalled();
  });

  it.each(["load", "save"] as const)(
    "prevents an A→B→A handoff from reusing A after its pending %s times out", async kind => {
      const api = fakeApi();
      const firstA = transport(api, "A");
      if (kind === "save") await loadSave(firstA.cloud, "A", "old A");
      const operation = kind === "load" ? firstA.cloud.load() : firstA.cloud.save("new A");
      const rejected = expect(operation).rejects.toThrow("airconsole-cloud-timeout");
      jest.advanceTimersByTime(timeout);
      await rejected;
      expect(firstA.fatal).toHaveBeenCalledTimes(1);
      firstA.cloud.dispose();

      const b = transport(api, "B");
      const bLoad = b.cloud.load();
      b.cloud.loaded({A: {[progressKey]: "late A"}});
      b.cloud.stored("A");
      b.cloud.loaded({B: {[progressKey]: "B progress"}});
      await expect(bLoad).resolves.toBe("B progress");
      const bSave = b.cloud.save("updated B");
      b.cloud.stored("B");
      await bSave;
      b.cloud.dispose();

      const requestsBeforeReturn = api.requestPersistentData.mock.calls.length;
      const writesBeforeReturn = api.storePersistentData.mock.calls.length;
      const returningA = transport(api, "A");
      await expect(returningA.cloud.load()).rejects.toThrow("airconsole-cloud-unavailable");
      returningA.cloud.loaded({A: {[progressKey]: "late A"}});
      returningA.cloud.stored("A");
      await expect(returningA.cloud.save("replacement A")).rejects.toThrow("airconsole-cloud-unavailable");
      expect(returningA.fatal).toHaveBeenCalledTimes(1);
      expect(api.requestPersistentData).toHaveBeenCalledTimes(requestsBeforeReturn);
      expect(api.storePersistentData).toHaveBeenCalledTimes(writesBeforeReturn);
      expect(b.fatal).not.toHaveBeenCalled();

      const freshApi = fakeApi();
      const recovered = transport(freshApi, "A");
      await loadSave(recovered.cloud, "A", "provider A after reload");
      expect(recovered.fatal).not.toHaveBeenCalled();
    },
  );

  it.each(["load", "save"] as const)(
    "retires A immediately when its pending %s is disposed, before a late callback", async kind => {
      const api = fakeApi();
      const oldA = transport(api, "A");
      if (kind === "save") await loadSave(oldA.cloud, "A", "saved A");
      const operation = kind === "load" ? oldA.cloud.load() : oldA.cloud.save("unconfirmed A");
      const rejected = expect(operation).rejects.toThrow("airconsole-cloud-disposed");
      oldA.cloud.dispose();
      await rejected;
      oldA.cloud.loaded({A: {[progressKey]: "late load"}});
      oldA.cloud.stored("A");
      expect(oldA.fatal).not.toHaveBeenCalled();
      expect(jest.getTimerCount()).toBe(0);
      const replacement = transport(api, "A");
      await expect(replacement.cloud.load()).rejects.toThrow("airconsole-cloud-unavailable");
      expect(replacement.fatal).toHaveBeenCalledTimes(1);
      const b = transport(api, "B");
      await loadSave(b.cloud, "B", "B progress");
    },
  );

  it("rejects an acknowledgement after ownership is lost and does not commit that value", async () => {
    const api = fakeApi();
    let owned = true;
    const {cloud, fatal} = transport(api, "A", () => owned);
    await loadSave(cloud, "A", "old A");
    const rejected = expect(cloud.save("new A")).rejects.toThrow("airconsole-cloud-owner-changed");
    owned = false;
    cloud.stored("A");
    await rejected;
    owned = true;
    await expect(cloud.load()).rejects.toThrow("airconsole-cloud-unavailable");
    expect(fatal).not.toHaveBeenCalled();
    await expect(transport(api, "A").cloud.load()).rejects.toThrow("airconsole-cloud-unavailable");
  });

  it("treats a throwing SDK send as ambiguous even when a callback arrives later", async () => {
    const api = fakeApi();
    const {cloud, fatal} = transport(api, "A");
    await loadSave(cloud, "A", "old A");
    api.storePersistentData.mockImplementationOnce(() => {throw new Error("send failed");});
    await expect(cloud.save("new A")).rejects.toThrow("airconsole-cloud-send-failed");
    cloud.stored("A");
    await expect(transport(api, "A").cloud.load()).rejects.toThrow("airconsole-cloud-unavailable");
    expect(fatal).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("allows the same UID to return after completed operations without an ambiguous request", async () => {
    const api = fakeApi();
    const first = transport(api, "A");
    await loadSave(first.cloud, "A", "old A");
    const saved = first.cloud.save("saved A");
    first.cloud.stored("A");
    await saved;
    first.cloud.dispose();
    const returning = transport(api, "A");
    await loadSave(returning.cloud, "A", "saved A");
    expect(returning.fatal).not.toHaveBeenCalled();
    expect(api.requestPersistentData).toHaveBeenCalledTimes(2);
  });
});
