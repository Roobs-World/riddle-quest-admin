import {readPlaygamaConfig} from "./playgamaConfig";
import {initializePlaygama} from "./playgamaSdk";

const root = document.getElementById("root");
if (!root) throw new Error("playgama-root-missing");
void Promise.resolve().then(() => initializePlaygama(readPlaygamaConfig())).then(async bridge => {
  const {mountPlaygamaGame} = await import("./mountPlaygamaGame");
  mountPlaygamaGame(root, bridge);
}).catch(async () => {
  const {showPlaygamaStartupError} = await import("./playgamaStartupError");
  showPlaygamaStartupError(root, window.bridge?.isInitialized ? window.bridge.platform.language : "en");
});
