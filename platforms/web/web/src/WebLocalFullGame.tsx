import {useMemo} from "react";
import {LocalFullGame} from "../../../../src/app/components/LocalFullGame";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";
import type {LifecycleCapability} from "../../../../src/platform/contracts/capabilities";
import {createWebGuestResultBreak} from "./WebGuestResultBreak";

/** Web guest play: the shared full game on the web target's browser-local save. */
export function WebLocalFullGame({sdk, multiplayerSignIn, lifecycle, externalInteractionBlocked, beforeResultContinue}: {
  sdk: YouTubeSdkPort; multiplayerSignIn?: () => void; lifecycle?: LifecycleCapability;
  externalInteractionBlocked?: boolean; beforeResultContinue?: () => Promise<void>;
}) {
  const resultBreak = useMemo(() => createWebGuestResultBreak({load: () => sdk.loadData(), save: value => sdk.saveData(value)}), [sdk]);
  return <LocalFullGame store={resultBreak.store} multiplayerSignIn={multiplayerSignIn} lifecycle={lifecycle}
    externalInteractionBlocked={externalInteractionBlocked}
    beforeResultContinue={beforeResultContinue ? () => resultBreak.beforeContinue(beforeResultContinue) : undefined} />;
}
