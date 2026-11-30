import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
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
    generateBundle(_options, bundle) {
      const startupModules = new Set(["index.html", "src/main.tsx", "src/playgamaSdk.ts", "src/playgamaConfig.ts"]
        .map(file => fileURLToPath(new URL(`../${file}`, import.meta.url))));
      const bundlerModules = new Set(["\0vite/preload-helper.js", "\0rolldown/runtime.js"]);
      const visited = new Set<string>();
      const inspectStartupChunk = (file: string) => {
        if (visited.has(file)) return;
        visited.add(file);
        const chunk = bundle[file];
        if (chunk?.type !== "chunk") throw new Error(`Playgama startup import is not a script: ${file}`);
        for (const id of Object.keys(chunk.modules)) {
          if (!startupModules.has(id) && !bundlerModules.has(id)) {
            throw new Error(`Playgama must initialize Bridge before loading game engines or assets: ${id}`);
          }
        }
        for (const imported of chunk.imports) inspectStartupChunk(imported);
      };
      const entry = Object.values(bundle).find(chunk => chunk.type === "chunk" && chunk.isEntry &&
        chunk.facadeModuleId === fileURLToPath(new URL("../index.html", import.meta.url)));
      if (!entry) throw new Error("Playgama HTML startup entry is missing");
      inspectStartupChunk(entry.fileName);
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
