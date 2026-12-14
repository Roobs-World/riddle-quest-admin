import type {MatchmakingCapability} from "../../../../../src/platform/contracts/capabilities";
import {createFirebaseRaceMatchmaking} from "../../../../../src/races/transport/browser/firebaseRaceMatchmaking";

/** Game Jolt has no native room API; shared server-owned races supply the actual multiplayer. */
export function createGameJoltMatchmaking(owner: {uid: string; isCurrent: () => boolean}) {
  const base = createFirebaseRaceMatchmaking(undefined, {liveSafety: true, liveHistory: true, liveRematch: true, directInvites: true});
  const live = base.live!;
  let active = true;
  const observers = new Set<() => void>();
  const current = () => active && owner.isCurrent();
  const assertCurrent = () => {if (!current()) throw new Error("gamejolt-races-retired");};
  const guarded = <Args extends unknown[], Result>(method: (...args: Args) => Promise<Result>) => async (...args: Args) => {
    assertCurrent(); const result = await method(...args); assertCurrent(); return result;
  };
  const matchmaking: MatchmakingCapability = {
    find: guarded(base.find),
    live: {
      join: guarded(input => live.join({...input, retirementAware: true, expectedOwnerId: owner.uid})),
      update: guarded(live.update),
      rematch: live.rematch ? guarded(input => live.rematch!({...input, retirementAware: true, expectedOwnerId: owner.uid})) : undefined,
      retireJoin: live.retireJoin ? input => live.retireJoin!({...input, expectedOwnerId: owner.uid}) : undefined,
      challenge: live.challenge ? guarded(live.challenge) : undefined,
      inbox: live.inbox ? guarded(live.inbox) : undefined,
      history: live.history ? guarded(live.history) : undefined,
      sendChallenge: live.sendChallenge ? guarded(live.sendChallenge) : undefined,
      confirmGuessReceipt: live.confirmGuessReceipt ? guarded(live.confirmGuessReceipt) : undefined,
      blockOpponent: live.blockOpponent ? guarded(live.blockOpponent) : undefined,
      reportOpponent: live.reportOpponent ? guarded(live.reportOpponent) : undefined,
      observe: live.observe ? (ticketId, onChange, onStatus) => {
        if (!current()) {onStatus(false); return () => {};}
        const unsubscribe = live.observe!(ticketId, () => {if (current()) onChange();}, value => {if (current()) onStatus(value);});
        const stop = () => {unsubscribe(); observers.delete(stop);}; observers.add(stop); return stop;
      } : undefined,
    },
  };
  return {matchmaking, retire() {active = false; for (const stop of observers) stop();}};
}
