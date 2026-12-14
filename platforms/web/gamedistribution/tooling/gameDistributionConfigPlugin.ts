import configuration from "../config.json";
import type {Plugin} from "vite";

/** The public provider ID is source-bound and embedded in the audited entrypoint. */
export function gameDistributionConfigPlugin(): Plugin {
  const gameId: string | null = configuration.gameId;
  if (gameId !== null && !/^[a-f0-9]{32}$/u.test(gameId)) throw new Error("Invalid GameDistribution game ID");
  return {
    name: "gamedistribution-config",
    transformIndexHtml(html) {
      const marker = '<meta name="gamedistribution-game-id" content="">';
      if (!html.includes(marker)) throw new Error("Missing GameDistribution configuration marker");
      return html.replace(marker, `<meta name="gamedistribution-game-id" content="${gameId ?? ""}">`);
    },
  };
}
