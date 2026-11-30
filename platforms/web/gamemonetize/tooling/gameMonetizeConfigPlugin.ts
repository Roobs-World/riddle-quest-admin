import configuration from "../config.json";
import type {Plugin} from "vite";
import {isGameMonetizeGameId} from "../src/gameMonetizeGameId";

/** The public provider ID is source-bound and embedded in the audited entrypoint. */
export function gameMonetizeConfigPlugin(): Plugin {
  const gameId: string | null = configuration.gameId;
  if (gameId !== null && !isGameMonetizeGameId(gameId)) throw new Error("Invalid GameMonetize game ID");
  return {
    name: "gamemonetize-config",
    transformIndexHtml(html) {
      const marker = '<meta name="gamemonetize-game-id" content="">';
      if (!html.includes(marker)) throw new Error("Missing GameMonetize configuration marker");
      return html.replace(marker, `<meta name="gamemonetize-game-id" content="${gameId ?? ""}">`);
    },
  };
}
