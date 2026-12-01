import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {GameMonetizePlatformEntry} from "./GameMonetizePlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./full-game.css";

const root = document.getElementById("root");
if (!root) throw new Error("gamemonetize-root-missing");
createRoot(root).render(<StrictMode><GameMonetizePlatformEntry /></StrictMode>);
