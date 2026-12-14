import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {GameDistributionPlatformEntry} from "./GameDistributionPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./full-game.css";

const root = document.getElementById("root");
if (!root) throw new Error("gamedistribution-root-missing");
createRoot(root).render(<StrictMode><GameDistributionPlatformEntry /></StrictMode>);
