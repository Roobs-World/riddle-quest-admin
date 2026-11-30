import {readFileSync} from "node:fs";
import {parseNewgroundsConfig, assertNewgroundsReleaseConfig} from "../src/newgroundsConfig.ts";

const config = parseNewgroundsConfig(JSON.parse(readFileSync(new URL("../newgrounds.config.json", import.meta.url), "utf8")));
assertNewgroundsReleaseConfig(config);
console.log("Newgrounds release configuration is populated; verify all IDs and API settings in the real hosted preview before publication.");
