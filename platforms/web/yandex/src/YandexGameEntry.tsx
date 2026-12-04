import {useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore} from "react";
import {PlayHostApp} from "../../../../src/app/components/PlayHostApp";
import {BridgeStartupRecovery} from "../../../../src/app/components/recovery/BridgeStartupRecovery";
import {SpinningWheelLoader} from "../../../../src/app/components/feedback/SpinningWheelLoader";
import {PlayerSaveRecoveryLayout} from "../../../../src/accounts/components/recovery/PlayerSaveRecoveryLayout";
import {usePlayerProjectionRecovery} from "../../../../src/accounts/hooks/usePlayerProjectionRecovery";
import {connectYandexGame, type ConnectedYandexGame} from "./connectYandexGame";
import {UNCONFIGURED_YANDEX_GAME, type YandexGameConfiguration} from "./yandexAuthority";

function YandexFullGame({game}: {game: ConnectedYandexGame}) {
  const {runtime, session, persistence} = game;
  const state = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot, runtime.getSnapshot);
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => root.current ? runtime.bindInputRoot(root.current) : undefined, [runtime]);
  const recovery = usePlayerProjectionRecovery(persistence, {
    lifecycle: runtime.lifecycle,
    canRecover: () => !runtime.getSnapshot().paused && !runtime.signal.aborted,
  });
  if (state.retired) return <BridgeStartupRecovery />;
  return <div ref={root}>
    <PlayerSaveRecoveryLayout recovery={recovery}>
      <PlayHostApp session={{...session, externalInteractionBlocked: state.paused}}
        onPlayable={runtime.gameReady} onGameplayActivityChange={runtime.setGameplay} />
    </PlayerSaveRecoveryLayout>
  </div>;
}

/** Full hosted-game composition. No production entry binds authority in this first source unit. */
export function YandexGameEntry({configuration = UNCONFIGURED_YANDEX_GAME}: {configuration?: YandexGameConfiguration}) {
  const [state, setState] = useState<{kind: "loading"} | {kind: "error"} | {kind: "ready"; game: ConnectedYandexGame}>({kind: "loading"});
  useEffect(() => {
    const abort = new AbortController();
    let game: ConnectedYandexGame | undefined;
    let active = true;
    setState({kind: "loading"});
    const timeout = setTimeout(() => {abort.abort(); if (active) setState({kind: "error"});}, 45_000);
    void connectYandexGame(configuration, abort.signal).then(async connected => {
      clearTimeout(timeout);
      if (!active) {await connected.dispose(); return;}
      game = connected; setState({kind: "ready", game});
    }).catch(() => {clearTimeout(timeout); if (active) setState({kind: "error"});});
    return () => {active = false; clearTimeout(timeout); abort.abort(); void game?.dispose().catch(() => undefined);};
  }, [configuration]);
  if (state.kind === "error") return <BridgeStartupRecovery />;
  if (state.kind === "loading") return <SpinningWheelLoader />;
  return <YandexFullGame key={state.game.session.platformPlayerId} game={state.game} />;
}
