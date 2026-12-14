import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {ItchPlatformEntry} from "./ItchPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./itch.css";

const root = document.getElementById("root");
if (!root) throw new Error("itch-root-missing");
createRoot(root).render(<StrictMode><ItchPlatformEntry /></StrictMode>);
