import {useMemo} from "react";
import {LocalFullGame, type ExtraAttemptVideoOutcome} from "../../../../src/app/components/LocalFullGame";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LifecycleCapability} from "../../../../src/platform/contracts/capabilities";
import {createWebGuestResultBreak} from "./WebGuestResultBreak";

/** Web guest play: the shared full game on the web target's browser-local save. */
export function WebLocalFullGame({sdk, multiplayerSignIn, lifecycle, externalInteractionBlocked, beforeResultContinue, requestRewardedContinue}: {
  sdk: YouTubeSdkPort; multiplayerSignIn?: () => void; lifecycle?: LifecycleCapability;
  externalInteractionBlocked?: boolean; beforeResultContinue?: () => Promise<void>;
  requestRewardedContinue?: () => Promise<ExtraAttemptVideoOutcome>;
}) {
  const resultBreak = useMemo(() => createWebGuestResultBreak({load: () => sdk.loadData(), save: value => sdk.saveData(value)}), [sdk]);
  return <LocalFullGame store={resultBreak.store} multiplayerSignIn={multiplayerSignIn} lifecycle={lifecycle}
    externalInteractionBlocked={externalInteractionBlocked} extraAttemptVideo={requestRewardedContinue}
    beforeResultContinue={beforeResultContinue ? () => resultBreak.beforeContinue(beforeResultContinue) : undefined} />;
}
