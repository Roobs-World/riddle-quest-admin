import {initializePoki} from "./pokiSdk";

const element = document.getElementById("root");
if (!element) throw new Error("poki-root-missing");
void initializePoki().then(async sdk => {
  const {mountPoki} = await import("./mountPoki");
  mountPoki(element, sdk);
});
