import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {GameJoltPlatformEntry} from "./GameJoltPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./gamejolt.css";
const root = document.getElementById("root");
if (!root) throw new Error("gamejolt-root-missing");
createRoot(root).render(<StrictMode><GameJoltPlatformEntry /></StrictMode>);
