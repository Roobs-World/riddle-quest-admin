import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {CrazyGamesPlatformEntry} from "./CrazyGamesPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./crazygames.css";

const root = document.getElementById("root");
if (!root) throw new Error("crazygames-root-missing");
createRoot(root).render(<StrictMode><CrazyGamesPlatformEntry /></StrictMode>);
