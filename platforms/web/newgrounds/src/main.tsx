import {createRoot} from "react-dom/client";
import {NewgroundsPlatformEntry} from "./NewgroundsPlatformEntry";
import "../../../../src/gameplay/styles/local-game.css";
import "./newgrounds.css";

const root = document.getElementById("root");
if (!root) throw new Error("newgrounds-root-missing");
createRoot(root).render(<NewgroundsPlatformEntry />);
