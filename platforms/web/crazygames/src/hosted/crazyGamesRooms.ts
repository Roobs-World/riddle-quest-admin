import type {MatchmakingCapability} from "../../../../../src/platform/contracts/capabilities";
import {LiveRaceChallengeSchema, LiveRaceViewSchema, type LiveRaceView} from "../../../../../src/races/contracts/index";
import {createFirebaseRaceMatchmaking} from "../../../../../src/races/transport/browser/firebaseRaceMatchmaking";
import type {CrazyGamesApi} from "../crazyGamesSdk";

const challengePattern = /^live_[a-f0-9]{64}$/u;
export function createCrazyGamesRooms(api: CrazyGamesApi, owner: {
  uid: string; isCurrent: () => boolean; onInvitation: (challengeId: string) => void; onShareLink: (url: string) => void;
}) {
  let active = true;
  let selection = 0;
  let inviteSequence = 0;
  let latestView: LiveRaceView | undefined;
  let roomTicketId: string | undefined;
  let joinRequestId: string | undefined;
  const observers = new Set<() => void>();
  const base = createFirebaseRaceMatchmaking(undefined, {liveSafety: true, liveHistory: true, liveRematch: true, directInvites: true});
  const transport = base.live!;
  const current = () => active && owner.isCurrent();
  const assertCurrent = () => { if (!current()) throw new Error("crazygames-room-retired"); };
  const clear = () => {
    latestView = undefined;
    roomTicketId = undefined;
    owner.onShareLink("");
    try { api.game.leftRoom?.(); } catch { /* Native presence cannot change authoritative membership. */ }
  };
  const publish = (input: unknown, epoch: number) => {
    const view = LiveRaceViewSchema.parse(input);
    if (!current() || epoch !== selection) return view;
    if (latestView?.ticketId === view.ticketId && latestView.serverNowMs > view.serverNowMs) return view;
    if (view.phase === "cancelled" || view.phase === "result") { ++selection; clear(); return view; }
    latestView = view;
    roomTicketId = view.ticketId;
    const roomId = view.challengeId ?? view.providerRoomId;
    if (!roomId) { try { api.game.leftRoom?.(); } catch {} return view; }
    const joinable = Boolean(view.challengeId && view.phase === "searching" && !view.opponent);
    try {
      api.game.updateRoom?.({roomId: `riddle-quest:${roomId}`, isJoinable: joinable,
        inviteParams: joinable ? {challengeId: view.challengeId!} : {}});
    } catch { /* Server membership and play remain available without native presence. */ }
    if (!joinable) owner.onShareLink("");
    return view;
  };
  const acceptInvitation = (params: Record<string, string> | null | undefined) => {
    const challengeId = params?.challengeId;
    if (!current() || typeof challengeId !== "string" || !challengePattern.test(challengeId)) return;
    const attempt = ++inviteSequence;
    void transport.challenge!({challengeId}).then(value => {
      const challenge = LiveRaceChallengeSchema.parse(value);
      if (!current() || attempt !== inviteSequence || challenge.challengeId !== challengeId ||
        !["available", "accepted", "own"].includes(challenge.status)) return;
      // The shared invitation screen still asks the player before entering the server lobby.
      owner.onInvitation(challengeId);
    }).catch(() => { /* Invalid or expired native hints never create a seat. */ });
  };
  const guarded = <Args extends unknown[], Result>(method: (...args: Args) => Promise<Result>) => async (...args: Args) => {
    assertCurrent();
    const result = await method(...args);
    assertCurrent();
    return result;
  };
  const matchmaking: MatchmakingCapability = {
    find: guarded(base.find),
    live: {
      ...transport,
      join: async input => {
        assertCurrent();
        const epoch = ++selection;
        joinRequestId = input.requestId;
        clear();
        const response = await transport.join({...input, retirementAware: true, expectedOwnerId: owner.uid});
        assertCurrent();
        return publish(response, epoch);
      },
      update: async input => {
        assertCurrent();
        const epoch = selection;
        const response = await transport.update(input);
        assertCurrent();
        if (roomTicketId !== input.ticketId) return LiveRaceViewSchema.parse(response);
        return publish(response, epoch);
      },
      rematch: transport.rematch ? async input => {
        assertCurrent();
        const epoch = ++selection;
        joinRequestId = input.requestId;
        clear();
        const response = await transport.rematch!({...input, retirementAware: true, expectedOwnerId: owner.uid});
        assertCurrent();
        return publish(response, epoch);
      } : undefined,
      retireJoin: transport.retireJoin ? async input => {
        const response = await transport.retireJoin!({...input, expectedOwnerId: owner.uid});
        if (current() && joinRequestId === input.requestId && response.status === "retired") { ++selection; clear(); }
        return response;
      } : undefined,
      challenge: guarded(async input => LiveRaceChallengeSchema.parse(await transport.challenge!(input))),
      inbox: transport.inbox ? guarded(transport.inbox) : undefined,
      history: transport.history ? guarded(transport.history) : undefined,
      sendChallenge: transport.sendChallenge ? guarded(transport.sendChallenge) : undefined,
      confirmGuessReceipt: transport.confirmGuessReceipt ? guarded(transport.confirmGuessReceipt) : undefined,
      blockOpponent: transport.blockOpponent ? guarded(transport.blockOpponent) : undefined,
      reportOpponent: transport.reportOpponent ? guarded(transport.reportOpponent) : undefined,
      observe: transport.observe ? (ticketId, onChange, onStatus) => {
        if (!current()) { onStatus(false); return () => {}; }
        const unsubscribe = transport.observe!(ticketId, () => { if (current()) onChange(); }, status => { if (current()) onStatus(status); });
        const stop = () => { unsubscribe(); observers.delete(stop); };
        observers.add(stop);
        return stop;
      } : undefined,
      shareChallenge: api.game.inviteLink ? async ({challengeId}) => {
        if (!current() || !challengePattern.test(challengeId) || latestView?.challengeId !== challengeId ||
          latestView.phase !== "searching" || latestView.opponent) return "error";
        try {
          const invitation = LiveRaceChallengeSchema.parse(await transport.challenge!({challengeId}));
          if (!current() || invitation.status !== "own" || latestView?.challengeId !== challengeId || latestView.opponent) return "error";
          const url = new URL(api.game.inviteLink!({challengeId}));
          if (url.protocol !== "https:" || url.username || url.password ||
            !(url.hostname === "crazygames.com" || url.hostname.endsWith(".crazygames.com"))) return "error";
          owner.onShareLink(url.href);
          // Presenting the genuine native link is not proof that anyone received or accepted it.
          return "success";
        } catch { return "error"; }
      } : undefined,
    },
  };
  if (api.game.addJoinRoomListener && api.game.removeJoinRoomListener) api.game.addJoinRoomListener(acceptInvitation);
  return {
    matchmaking,
    initialize() { acceptInvitation(api.game.inviteParams); },
    retire() {
      if (!active) return;
      active = false; ++selection; ++inviteSequence;
      api.game.removeJoinRoomListener?.(acceptInvitation);
      for (const stop of observers) stop();
      clear();
    },
  };
}
