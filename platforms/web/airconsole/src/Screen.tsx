import {useRef, useSyncExternalStore} from "react";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {RemoteButton, RemoteControlsContext} from "../../../../src/gameplay/remote/RemoteControls";
import {youtubeDirection, youtubeText} from "../../../../src/localization/copy/localGameCopy";
import {airconsoleCopy} from "./airconsoleCopy";
import type {ScreenRuntime} from "./airconsoleScreen";

export function Screen({runtime}: {runtime: ScreenRuntime}) {
  const gameViewport = useRef<HTMLDivElement>(null);
  const state = useSyncExternalStore(runtime.subscribe, runtime.getSnapshot);
  const locale = state.locale;
  const text = (key: Parameters<typeof youtubeText>[1]) => youtubeText(locale, key);
  const copy = airconsoleCopy(locale);
  if (state.failed) return <main className="ac-wait" lang={locale} dir={youtubeDirection(locale)}><h1>{text("title")}</h1><p role="alert">{text("operationFailed")}</p><button onClick={() => location.reload()}>{text("retry")}</button></main>;
  return <RemoteControlsContext.Provider value={runtime.registry.port}>
    <div className="ac-screen" lang={locale} dir={youtubeDirection(locale)}>
      <header className="ac-header"><p>{state.owner ? copy.savedOwner : copy.connect}</p><p>{copy.controls}</p>{state.owner && <nav aria-label={text("progress")}><RemoteButton aria-label={`${text("progress")} ↑`} disabled={state.paused} onClick={() => gameViewport.current?.scrollBy({top: -300})}>↑</RemoteButton><RemoteButton aria-label={`${text("progress")} ↓`} disabled={state.paused} onClick={() => gameViewport.current?.scrollBy({top: 300})}>↓</RemoteButton></nav>}</header>
      {state.owner && <div ref={gameViewport} inert={state.paused} className="ac-game">
        <YouTubePlayableApp key={state.owner.uid} sdk={state.owner.sdk} inputDevice="desktop" enableInteractiveGuidance
          onNaturalBreak={state.owner.requestBreak}
          renderSettings={({locale: gameLocale}) => <p>{airconsoleCopy(gameLocale).savedOwner}</p>} />
      </div>}
      {state.paused && <div className="ac-pause" role="status">{state.owner ? text("paused") : copy.connect}</div>}
    </div>
  </RemoteControlsContext.Provider>;
}
