import {describe, expect, it, jest} from "@jest/globals";
import {createRedditLiveSignals} from "../realtime/createRedditLiveSignals";
import {REDDIT_LIVE_REFRESH_CHANNEL, REDDIT_LIVE_REFRESH_MESSAGE} from "../shared/redditRealtime";

const fixture = () => {
  type Provider = Parameters<typeof createRedditLiveSignals>[0];
  const connections: Parameters<Provider["connect"]>[0][] = [];
  let visible = true;
  let connected = false;
  let visibility: (() => void) | undefined;
  const disconnect = jest.fn();
  const observe = createRedditLiveSignals({
    connect: options => {connections.push(options);}, disconnect,
    isConnected: () => connected, isVisible: () => visible,
    onVisibilityChange: callback => {visibility = callback; return () => {visibility = undefined;};},
  });
  return {observe, connections, disconnect,
    visible(value: boolean) {visible = value; visibility?.();},
    connect() {connected = true; connections.at(-1)?.onConnect();},
  };
};

describe("Reddit public live-race invalidations", () => {
  it("shares a single SDK connection without sending ticket or player data", () => {
    const f = fixture();
    const a = jest.fn(); const b = jest.fn(); const status = jest.fn();
    const stopA = f.observe("a".repeat(64), a, status);
    const stopB = f.observe("b".repeat(64), b, status);
    expect(f.connections).toHaveLength(1);
    expect(f.connections[0]?.channel).toBe(REDDIT_LIVE_REFRESH_CHANNEL);
    f.connect();
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    f.connections[0]?.onMessage(REDDIT_LIVE_REFRESH_MESSAGE);
    expect(a).toHaveBeenCalledTimes(2);
    stopA(); stopA();
    expect(f.disconnect).not.toHaveBeenCalled();
    f.connections[0]?.onMessage(REDDIT_LIVE_REFRESH_MESSAGE);
    expect(a).toHaveBeenCalledTimes(2);
    expect(b).toHaveBeenCalledTimes(3);
    stopB();
    expect(f.disconnect).toHaveBeenCalledTimes(1);
    f.connections[0]?.onMessage(REDDIT_LIVE_REFRESH_MESSAGE);
    expect(b).toHaveBeenCalledTimes(3);
  });

  it("drops malformed messages and hidden or retired connection callbacks", () => {
    const f = fixture(); const changed = jest.fn(); const status = jest.fn();
    const stop = f.observe("a".repeat(64), changed, status);
    const old = f.connections[0]!;
    for (const value of [null, [], {type: "race-refresh", version: 2}, {...REDDIT_LIVE_REFRESH_MESSAGE, score: 10}]) old.onMessage(value);
    expect(changed).not.toHaveBeenCalled();
    f.visible(false);
    old.onConnect(); old.onMessage(REDDIT_LIVE_REFRESH_MESSAGE);
    expect(changed).not.toHaveBeenCalled();
    f.visible(true);
    expect(f.connections).toHaveLength(2);
    f.connect();
    expect(changed).toHaveBeenCalledTimes(1);
    old.onDisconnect();
    expect(status).toHaveBeenLastCalledWith(true);
    stop();
  });

  it("does not connect a hidden view or invalid seat and preserves polling on SDK failure", () => {
    const f = fixture(); const status = jest.fn();
    f.observe("invalid", jest.fn(), status)();
    expect(f.connections).toHaveLength(0);
    f.visible(false);
    const stop = f.observe("a".repeat(64), jest.fn(), status);
    expect(f.connections).toHaveLength(0);
    stop();
    const observe = createRedditLiveSignals({connect() {throw new Error("not available");}, disconnect() {},
      isConnected: () => false, isVisible: () => true, onVisibilityChange: () => () => undefined});
    const cleanup = observe("a".repeat(64), jest.fn(), status);
    expect(status).toHaveBeenLastCalledWith(false);
    cleanup();
  });
});
