import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {SdkLocalFullGame} from "../../../../src/app/components/SdkLocalFullGame";
import {createNoAdsGamesPort} from "./NoAdsGamesPort";
import "../../../../src/gameplay/styles/local-game.css";
import "./full-game.css";

const root = document.getElementById("root");
if (!root) throw new Error("noadsgames-root-missing");
const sdk = createNoAdsGamesPort();
createRoot(root).render(<StrictMode><div className="sdk-full"><SdkLocalFullGame sdk={sdk} /></div></StrictMode>);
