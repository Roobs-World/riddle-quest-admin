import {LiveRaceViewSchema, LiveRaceChallengeSchema, ListLiveRaceHistoryResponseSchema, LiveGuessReceiptResultSchema,
  RetireLiveRaceJoinResponseSchema, RaceMatchResponseSchema, SendLiveRaceChallengeResponseSchema,
  BlockSocialRivalResponseSchema, ReportSocialRivalResponseSchema, type LiveRaceView,
  type RaceLocale, type LiveRaceCapability} from "../../../../../src/races/contracts/index";
import type {MatchmakingCapability} from "../../../../../src/platform/contracts/capabilities";
import type {GamePixRuntime, GamePixInviteParams} from "../sdkTypes";
import {boundedSdkCall, type GamePixClient} from "./GamePixClient";
import {raceMatchmakingFailureResult} from "../../../../../src/races/browser/raceMatchmakingFailure";

export function parseGamePixInvite(value: unknown): {challengeId: string} | null {
  if (value === null || value === undefined) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("gamepix-invalid-invite");
  const fields = Object.entries(value);
  if (fields.length > 16 || new TextEncoder().encode(JSON.stringify(value)).byteLength > 1024 || fields.some(([key, item]) =>
    !/^[A-Za-z0-9_]{1,32}$/u.test(key) || !(typeof item === "string" && item.length <= 256 ||
      typeof item === "number" && Number.isFinite(item) || typeof item === "boolean"))) throw new Error("gamepix-invalid-invite");
  const data = value as Record<string, unknown>;
  if (fields.length !== 1 || typeof data.challengeId !== "string" || !/^live_[a-f0-9]{64}$/u.test(data.challengeId)) {
    throw new Error("gamepix-invalid-invite");
  }
  return {challengeId: data.challengeId};
}

export function createGamePixMatchmaking(client: GamePixClient, sdk: GamePixRuntime, isPaused: () => boolean) {
  let active = true;
  let current: LiveRaceView | null = null;
  let currentRequest: string | undefined;
  let joinVersion = 0;
  const listeners = new Set<() => void>();
  const assertCurrent = () => {client.assertCurrent(); if (!active) throw new Error("gamepix-races-retired");};
  const assertInteractive = () => {assertCurrent(); if (isPaused()) throw new Error("gamepix-paused");};
  const publish = (view: LiveRaceView) => {
    assertCurrent();
    if (current?.ticketId === view.ticketId && current.serverNowMs >= view.serverNowMs) return;
    current = view;
    const joinable = view.phase === "searching" && !!view.challengeId && view.opponent === null;
    try {sdk.multiplayer.updateRoom({roomId: view.challengeId ?? view.ticketId, isJoinable: joinable,
      inviteParams: view.challengeId ? {challengeId: view.challengeId} : {}});} catch { /* Presence cannot alter authoritative play. */ }
    for (const listener of listeners) listener();
  };
  const leave = () => {current = null; currentRequest = undefined; try {sdk.multiplayer.leftRoom();} catch { /* Best-effort native presence. */ } for (const listener of listeners) listener();};
  const live: LiveRaceCapability = {
    async join(input) {
      assertInteractive();
      const version = ++joinVersion;
      const view = LiveRaceViewSchema.parse(await client.call("race.live.join", {...input, retirementAware: true, expectedOwnerId: client.uid}));
      if (version === joinVersion) {currentRequest = input.requestId; publish(view);}
      return view;
    },
    async update(input) {
      if (input.action === "poll" || input.action === "leave") assertCurrent(); else assertInteractive();
      const view = LiveRaceViewSchema.parse(await client.call("race.live.update", input));
      assertCurrent();
      if (input.action === "leave") {if (current?.ticketId === input.ticketId) leave();}
      else if (current?.ticketId === input.ticketId) publish(view);
      return view;
    },
    async rematch(input) {return live.join(input);},
    async retireJoin(input) {
      assertCurrent(); const result = RetireLiveRaceJoinResponseSchema.parse(await client.call("race.live.retire", {...input, expectedOwnerId: client.uid}));
      assertCurrent();
      if (result.status === "retired" && currentRequest === input.requestId) {++joinVersion; leave();} return result;
    },
    async confirmGuessReceipt(input) {return LiveGuessReceiptResultSchema.parse(await client.call("race.live.receipt", input));},
    async history(locale) {return ListLiveRaceHistoryResponseSchema.parse(await client.call("race.live.history", {locale, limit: 20}));},
    async challenge(input) {
      const result = LiveRaceChallengeSchema.parse(await client.call("race.live.challenge", input));
      if (result.challengeId !== input.challengeId) throw new Error("gamepix-invite-mismatch");
      return result;
    },
    async inbox() {
      const values = await client.call("race.live.inbox", {});
      if (!Array.isArray(values) || values.length > 10) throw new Error("gamepix-invites-invalid");
      return values.map(value => LiveRaceChallengeSchema.parse(value));
    },
    async sendChallenge(input) {assertInteractive(); return SendLiveRaceChallengeResponseSchema.parse(await client.call("race.live.send", input));},
    async blockOpponent(input) {assertInteractive(); return BlockSocialRivalResponseSchema.parse(await client.call("safety.block", input));},
    async reportOpponent(input) {assertInteractive(); return ReportSocialRivalResponseSchema.parse(await client.call("safety.report", input));},
    async shareChallenge(input) {
      assertInteractive();
      if (!current || current.challengeId !== input.challengeId || current.phase !== "searching" || current.opponent) return "error";
      // The provider panel opens only after the authoritative joinable room was reported.
      const result = await boundedSdkCall(sdk.multiplayer.showInvite()); assertCurrent();
      return result.success && result.code === 200 ? "success" : result.code === 401 ? "cancelled" : "error";
    },
  };
  const matchmaking: MatchmakingCapability = {live,
    async find(input) {
      try {assertInteractive(); return {status: "success", value: RaceMatchResponseSchema.parse(await client.call("race.match", typeof input === "string" ? {locale: input} : input))};}
      catch (error) {return raceMatchmakingFailureResult(error);}
    }};
  return {matchmaking, live,
    getRoom: () => current,
    subscribe(listener: () => void) {listeners.add(listener); return () => {listeners.delete(listener);};},
    async copyInviteLink() {
      assertInteractive();
      const challengeId = current?.phase === "searching" && current.opponent === null ? current.challengeId : undefined;
      if (!challengeId) throw new Error("gamepix-room-not-joinable");
      const params: GamePixInviteParams = {challengeId};
      const result = await boundedSdkCall(sdk.multiplayer.inviteLink(params)); assertCurrent();
      if (!result.success || result.code !== 200 || typeof result.url !== "string") throw new Error("gamepix-invite-unavailable");
      const url = new URL(result.url);
      if (url.protocol !== "https:" || url.username || url.password ||
        !(url.hostname === "gamepix.com" || url.hostname.endsWith(".gamepix.com"))) throw new Error("gamepix-invite-invalid");
      await navigator.clipboard.writeText(url.href);
    },
    async createPrivate(locale: RaceLocale, requestId: string) {
      return live.join({locale, categoryId: "mixed", requestId, createChallenge: true, requiresReady: true});
    },
    retire() {if (!active) return; active = false; leave(); listeners.clear();},
  };
}
