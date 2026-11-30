import {readFileSync} from "node:fs";
import type {Plugin} from "vite";
import {parsePlaygamaConfig, playgamaBridgeConfig} from "../src/playgamaConfig.ts";

export function playgamaConfigPlugin(): Plugin {
  const read = () => parsePlaygamaConfig(JSON.parse(readFileSync(new URL("../playgama.config.json", import.meta.url), "utf8")));
  return {
    name: "riddle-quest-playgama-config",
    transformIndexHtml(html) {
      if (!html.includes("__PLAYGAMA_CONFIG__")) throw new Error("Playgama HTML config marker missing");
      return html.replace("__PLAYGAMA_CONFIG__", JSON.stringify(read()).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;"));
    },
    generateBundle() {
      this.emitFile({type: "asset", fileName: "playgama-bridge-config.json", source: JSON.stringify(playgamaBridgeConfig(read()), null, 2) + "\n"});
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url?.split("?")[0] !== "/playgama-bridge-config.json") { next(); return; }
        response.setHeader("Content-Type", "application/json");
        response.end(JSON.stringify(playgamaBridgeConfig(read())));
      });
    },
  };
}
