import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {YouTubePlayableApp} from "../../../../src/gameplay/components/local/LocalGameApp";
import {createNoAdsGamesPort} from "./NoAdsGamesPort";
import "../../../../src/gameplay/styles/local-game.css";

const root = document.getElementById("root");
if (!root) throw new Error("noadsgames-root-missing");
const sdk = createNoAdsGamesPort();
createRoot(root).render(<StrictMode><YouTubePlayableApp sdk={sdk} /></StrictMode>);
