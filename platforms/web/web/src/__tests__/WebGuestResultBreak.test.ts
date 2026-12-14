import {expect, it, jest} from "@jest/globals";
import {createWebGuestResultBreak} from "../WebGuestResultBreak";

it("does not request a break based only on loaded or unsaved local state", async () => {
  const request = jest.fn(async () => {});
  const gate = createWebGuestResultBreak({load: async () => "old-save", save: async () => {}});
  expect(await gate.store.load()).toBe("old-save");
  await gate.beforeContinue(request);
  expect(request).not.toHaveBeenCalled();
});

it("admits a break only after the latest save completes, and suppresses it during the next write", async () => {
  let finish = () => {};
  const writes: string[] = [];
  const gate = createWebGuestResultBreak({load: async () => "", save: value => {
    writes.push(value); return new Promise<void>(resolve => {finish = resolve;});
  }});
  const request = jest.fn(async () => {});
  const first = gate.store.save("completed-round");
  await gate.beforeContinue(request); expect(request).not.toHaveBeenCalled();
  finish(); await first;
  await gate.beforeContinue(request); expect(request).toHaveBeenCalledTimes(1);
  const second = gate.store.save("newer-round");
  await gate.beforeContinue(request); expect(request).toHaveBeenCalledTimes(1);
  finish(); await second;
  await gate.beforeContinue(request); expect(request).toHaveBeenCalledTimes(2);
  expect(writes).toEqual(["completed-round", "newer-round"]);
});

it("keeps failed saves ineligible until a later complete write succeeds", async () => {
  let fail = false;
  const gate = createWebGuestResultBreak({load: async () => "", save: async () => {if (fail) throw new Error("storage full");}});
  const request = jest.fn(async () => {});
  await gate.store.save("first"); fail = true;
  await expect(gate.store.save("failed completion")).rejects.toThrow("storage full");
  await gate.beforeContinue(request); expect(request).not.toHaveBeenCalled();
  fail = false; await gate.store.save("full recovered state");
  await gate.beforeContinue(request); expect(request).toHaveBeenCalledTimes(1);
});

it("does not let an older success authorize ads after a newer failed write", async () => {
  let finish = () => {};
  const gate = createWebGuestResultBreak({load: async () => "", save: value => value === "old"
    ? new Promise<void>(resolve => {finish = resolve;}) : Promise.reject(new Error("newer failed"))});
  const request = jest.fn(async () => {});
  const old = gate.store.save("old");
  await expect(gate.store.save("new")).rejects.toThrow("newer failed");
  finish(); await old;
  await gate.beforeContinue(request); expect(request).not.toHaveBeenCalled();
});
