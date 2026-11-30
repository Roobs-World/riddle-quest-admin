import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {GameSnacksCanvasApp, GameSnacksUnavailable} from "./GameSnacksCanvasApp";
import "./canvas/canvas.css";
import {createGameSnacksSdkPort} from "./GameSnacksSdkPort";
/** Provides root behavior. */
const root = document.getElementById("root");
if (!root) throw new Error("gamesnacks-root-missing");

const sdk = window.GameSnacks ? createGameSnacksSdkPort() : null;

createRoot(root).render(
  <StrictMode>
    {sdk ? <GameSnacksCanvasApp sdk={sdk} /> : <GameSnacksUnavailable />}
  </StrictMode>,
);
