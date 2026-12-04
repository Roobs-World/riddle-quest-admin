import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {SdkLocalFullGame} from "../components/SdkLocalFullGame";
import {createStandaloneSdkPort} from "./standaloneSdk";
import "../../gameplay/styles/local-game.css";
import "./standalone.css";
/** Provides target behavior. */
const target = import.meta.env.VITE_PLATFORM_TARGET;
if (target !== "netflix" && target !== "yahoo") throw new Error("standalone-target-invalid");
/** Provides root behavior. */
const root = document.getElementById("root");
if (!root) throw new Error(`${target}-root-missing`);

/** Provider-neutral hosts get the full game on the browser-local save. */
const sdk = createStandaloneSdkPort();

createRoot(root).render(
  <StrictMode>
    <div className="standalone-full"><SdkLocalFullGame sdk={sdk} /></div>
  </StrictMode>,
);
