import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {PlayKovoPlatformEntry} from "./PlayKovoPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./full-game.css";

const root = document.getElementById("root");
if (!root) throw new Error("playkovo-root-missing");
createRoot(root).render(<StrictMode><PlayKovoPlatformEntry /></StrictMode>);
