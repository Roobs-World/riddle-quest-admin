import {describe, expect, it} from "@jest/globals";
import {createRaceAnalyticsMessage} from "../raceAnalytics";
import {withLiveRaceAnalytics} from "../analytics/liveRaceAnalytics";
import type {LiveRaceCapability, LiveRaceView} from "../contracts/index";
import {configurePlatformAnalytics, type SanitizedAnalyticsParams} from "../../observability/analytics/eventsRuntime";

describe("race analytics privacy", () => {
  it("keeps only the metric fields allowlisted for each event", () => {
    expect(
      createRaceAnalyticsMessage("race_completed", {
        result: "player_win",
        correctCount: 10,
        hintPenaltyMs: 15_000,
        skipPenaltyMs: 45_000,
        adjustedFinishMs: 91_000,
        guess: "secret answer",
        clue: "secret clue",
        token: "secret token",
        playerId: "direct identifier",
      }),
    ).toEqual({
      type: "game:analytics",
      requestId: expect.stringMatching(/^race-analytics-/),
      payload: {
        eventName: "race_completed",
        params: {
          result: "player_win",
          correctCount: 10,
          hintPenaltyMs: 15_000,
          skipPenaltyMs: 45_000,
          adjustedFinishMs: 91_000,
        },
      },
    });
  });

  it("supports empty metrics and rejects oversized allowlisted strings", () => {
    expect(createRaceAnalyticsMessage("race_started").payload.params).toEqual({});
    expect(createRaceAnalyticsMessage("race_completed", {result: "x".repeat(81)}).payload.params).toEqual({});
  });
});

describe("live race analytics selection", () => {
  it("preserves caller cancellation while native audience preparation is pending", async () => {
    const lifetime = new AbortController();
    let release!: () => void;
    const preparation = new Promise<void>(resolve => {release = resolve;});
    let received: AbortSignal | undefined;
    const provider: LiveRaceCapability = {
      join: async () => {throw new Error("Unexpected seat creation");},
      update: async () => {throw new Error("Unexpected seat update");},
      async chooseChallenge(signal) {
        expect(this).toBe(provider);
        received = signal;
        await preparation;
        return signal?.aborted ? {status: "cancelled"} : {status: "success", value: provider};
      },
    };
    const selected = withLiveRaceAnalytics(provider, () => true).chooseChallenge!(lifetime.signal);
    lifetime.abort();
    release();
    await expect(selected).resolves.toEqual({status: "cancelled"});
    expect(received).toBe(lifetime.signal);
  });

  it("retains analytics and a usable selected transport after the selection lifetime ends", async () => {
    const lifetime = new AbortController();
    const events: Array<{name: string; params: SanitizedAnalyticsParams}> = [];
    const stop = configurePlatformAnalytics((name, params) => {events.push({name, params});});
    const view: LiveRaceView = {ticketId: "d".repeat(64), challengeId: `live_${"d".repeat(64)}`,
      phase: "searching", serverNowMs: 1000, searchEndsAtMs: 10000, startsAtMs: null,
      player: {displayName: "Fixture", avatarUrl: null, bot: false, correctCount: 0}, opponent: null,
      run: null, result: null, rewardCoins: 0};
    const selected: LiveRaceCapability = {
      async join() {expect(this).toBe(selected); return view;},
      update: async () => {throw new Error("Unexpected seat update");},
    };
    const provider: LiveRaceCapability = {
      join: async () => {throw new Error("Unselected transport cannot create the private seat");},
      update: async () => {throw new Error("Unexpected seat update");},
      chooseChallenge: async () => ({status: "success", value: selected}),
    };
    try {
      const result = await withLiveRaceAnalytics(provider, () => true).chooseChallenge!(lifetime.signal);
      if (result.status !== "success") throw new Error("Fixture selection failed");
      lifetime.abort();
      await expect(result.value.join({locale: "en", categoryId: "mixed", createChallenge: true,
        requestId: "private-join-fixture"})).resolves.toBe(view);
      expect(events).toEqual(expect.arrayContaining([
        {name: "live_race_audience_result", params: {status: "success"}},
        {name: "live_race_joined", params: {category_id: "mixed", locale: "en", kind: "private", resumed: false}},
      ]));
    } finally {stop();}
  });
});
