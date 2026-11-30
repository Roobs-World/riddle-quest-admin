import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {KongregatePlatformEntry} from "./KongregatePlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./kongregate.css";

const root = document.getElementById("root");
if (!root) throw new Error("kongregate-root-missing");
createRoot(root).render(<StrictMode><KongregatePlatformEntry /></StrictMode>);
