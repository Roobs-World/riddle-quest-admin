import {createRoot} from "react-dom/client";
import {PlaygamaPlatformEntry} from "./PlaygamaPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./playgama.css";

const root = document.getElementById("root");
if (!root) throw new Error("playgama-root-missing");
createRoot(root).render(<PlaygamaPlatformEntry />);
