import {createRoot} from "react-dom/client";
import {PlaygamaPlatformEntry} from "./PlaygamaPlatformEntry";
import type {PlaygamaBridge} from "./playgamaSdk";
import "../../../../src/gameplay/styles/local-game.css";
import "./playgama.css";

export function mountPlaygamaGame(root: HTMLElement, bridge: PlaygamaBridge): void {
  createRoot(root).render(<PlaygamaPlatformEntry bridge={bridge} />);
}
