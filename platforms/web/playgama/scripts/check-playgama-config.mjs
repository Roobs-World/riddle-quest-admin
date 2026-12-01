import {readFileSync} from "node:fs";
import {parsePlaygamaConfig, assertPlaygamaReleaseConfig} from "../src/playgamaConfig.ts";
const config = parsePlaygamaConfig(JSON.parse(readFileSync(new URL("../playgama.config.json", import.meta.url), "utf8")));
assertPlaygamaReleaseConfig(config);
console.log("Playgama project configuration is populated; exact hosted API verification and publication remain provider steps.");
