import {createRoot} from "react-dom/client";
import {PokiPlatformEntry} from "./PokiPlatformEntry";
import {createPokiSession} from "./PokiSession";
import type {PokiSdk} from "./pokiSdk";
import "../../../../src/gameplay/styles/local-game.css";
import "./poki.css";

export function mountPoki(element: HTMLElement, native: PokiSdk | null): void {
  const session = createPokiSession(native);
  createRoot(element).render(<PokiPlatformEntry session={session} />);
  window.addEventListener("pagehide", event => { if (!event.persisted) session.retire(); });
}
