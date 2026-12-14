import {getFunctions} from "firebase/functions";
import {firebaseApp} from "../../../../src/platform/firebase/browserClient";
import {encryptedHttpsCallable} from "../../../../src/platform/firebase/encryptedCallable";
import {createFirebaseRaceMatchmaking} from "../../../../src/races/transport/browser/firebaseRaceMatchmaking";
import {LiveRaceViewSchema, type JoinLiveRace} from "../../../../src/races/contracts/index";
import type {DiscordNativeSession} from "./nativeSession";
export function createDiscordMatchmaking(native: DiscordNativeSession, uid: string, isCurrent: () => boolean) {
  const base = createFirebaseRaceMatchmaking(undefined, {liveHistory: true, liveSafety: true});
  const join = encryptedHttpsCallable<JoinLiveRace, unknown>(getFunctions(firebaseApp, "europe-west1"), "joinDiscordActivityRace");
  return {...base, live: {...base.live!,
    async join(input: JoinLiveRace) {
      if (!isCurrent()) throw new Error("discord-owner-retired");
      const result = await join({...input, expectedOwnerId: uid, retirementAware: true});
      if (!isCurrent()) throw new Error("discord-owner-retired");
      return LiveRaceViewSchema.parse(result.data);
    },
    async shareChallenge() {try {await native.invite(); return "success" as const;} catch {return "error" as const;}},
  }};
}
