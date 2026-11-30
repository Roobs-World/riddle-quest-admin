import assert from "node:assert/strict";
import test from "node:test";
import {publishRedditLiveSignal, shouldSignalRedditLiveMutation} from "./redditLiveSignals.ts";
import {REDDIT_LIVE_REFRESH_CHANNEL, REDDIT_LIVE_REFRESH_MESSAGE} from "../shared/redditRealtime.ts";

test("only acknowledged live mutations can trigger public invalidation", () => {
  const success = {status: 200, payload: {ok: true}};
  assert.equal(shouldSignalRedditLiveMutation("race.live.join", {}, success), true);
  for (const action of ["ready", "guess", "hint", "skip", "leave"]) {
    assert.equal(shouldSignalRedditLiveMutation("race.live.update", {action}, success), true);
  }
  for (const action of ["poll", undefined, "unknown"]) {
    assert.equal(shouldSignalRedditLiveMutation("race.live.update", {action}, success), false);
  }
  for (const result of [{status: 403, payload: {ok: true}}, {status: 200, payload: {ok: false}}, {status: 200, payload: null}]) {
    assert.equal(shouldSignalRedditLiveMutation("race.live.join", {}, result), false);
  }
  assert.equal(shouldSignalRedditLiveMutation("profile.load", {}, success), false);
});

test("acknowledged retirement wakes opponents without signaling superseded cleanup", () => {
  const response = (status: unknown) => ({status: 200, payload: {ok: true, result: {status}}});
  assert.equal(shouldSignalRedditLiveMutation("race.live.retire", {}, response("retired")), true);
  for (const status of ["superseded", "pending", undefined]) {
    assert.equal(shouldSignalRedditLiveMutation("race.live.retire", {}, response(status)), false);
  }
  for (const result of [
    {status: 503, payload: {ok: true, result: {status: "retired"}}},
    {status: 200, payload: {ok: false, result: {status: "retired"}}},
    {status: 200, payload: {ok: true}},
    {status: 200, payload: {ok: true, result: null}},
  ]) assert.equal(shouldSignalRedditLiveMutation("race.live.retire", {}, result), false);
});

test("concurrent mutations publish one generic message per installation throttle window", async () => {
  let claimed = false;
  const sent: unknown[] = [];
  const input: Parameters<typeof publishRedditLiveSignal>[0] = {
    now: () => 1000,
    redis: {async set(_key, value, options) {
      assert.equal(value, "1");
      assert.equal(options?.nx, true);
      assert.equal(options?.expiration?.getTime(), 2000);
      if (claimed) return "";
      claimed = true;
      return "OK";
    }},
    async send(channel, message) {sent.push([channel, message]);},
  };
  await Promise.all([publishRedditLiveSignal(input), publishRedditLiveSignal(input)]);
  assert.deepEqual(sent, [[REDDIT_LIVE_REFRESH_CHANNEL, REDDIT_LIVE_REFRESH_MESSAGE]]);
});

test("optional Redis and delivery failures do not fail the acknowledged game command", async () => {
  let sent = false;
  await publishRedditLiveSignal({redis: {async set() {throw new Error("redis unavailable");}},
    async send() {sent = true;}});
  assert.equal(sent, false);
  await publishRedditLiveSignal({redis: {async set() {return "OK";}},
    async send() {throw new Error("realtime unavailable");}});
});

test("a stalled notification cannot hold gameplay indefinitely", async () => {
  await publishRedditLiveSignal({redis: {set: () => new Promise(() => undefined)},
    async send() {assert.fail("unconfirmed claim cannot broadcast");}});
});
