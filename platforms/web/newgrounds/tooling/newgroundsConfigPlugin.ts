import {readFileSync} from "node:fs";
import type {Plugin} from "vite";
import {parseNewgroundsConfig} from "../src/newgroundsConfig.ts";

export function newgroundsConfigPlugin(): Plugin {
  const file = new URL("../newgrounds.config.json", import.meta.url);
  return {
    name: "riddle-quest-newgrounds-config",
    transformIndexHtml(html) {
      const config = JSON.stringify(parseNewgroundsConfig(JSON.parse(readFileSync(file, "utf8"))));
      if (!html.includes("__NEWGROUNDS_CONFIG__")) throw new Error("Newgrounds config marker missing");
      return html.replace("__NEWGROUNDS_CONFIG__", config.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;"));
    },
  };
}
