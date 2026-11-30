import {useMemo} from "react";
import {LocalFullGame} from "../../../../src/app/components/LocalFullGame";
import type {YouTubeSdkPort} from "../../../../src/platform/contracts/localGamePolicy";

/** Web guest play: the shared full game on the web target's browser-local save. */
export function WebLocalFullGame({sdk, multiplayerSignIn}: {sdk: YouTubeSdkPort; multiplayerSignIn?: () => void}) {
  const store = useMemo(() => ({load: () => sdk.loadData(), save: (value: string) => sdk.saveData(value)}), [sdk]);
  return <LocalFullGame store={store} multiplayerSignIn={multiplayerSignIn} />;
}
