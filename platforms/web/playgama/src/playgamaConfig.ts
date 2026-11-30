export type PlaygamaConfig = Readonly<{
  projectId: string | null;
  channel: "playgama" | "playgama_sandbox";
  gameOrigins: readonly string[];
}>;

export function parsePlaygamaConfig(value: unknown): PlaygamaConfig {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("playgama-config-invalid");
  const row = value as Record<string, unknown>;
  if (Object.keys(row).sort().join(",") !== "channel,gameOrigins,projectId" ||
    (row.projectId !== null && (typeof row.projectId !== "string" || !/^[A-Za-z0-9_-]{1,120}$/u.test(row.projectId))) ||
    (row.channel !== "playgama" && row.channel !== "playgama_sandbox") || !Array.isArray(row.gameOrigins)) {
    throw new Error("playgama-config-invalid");
  }
  const gameOrigins = row.gameOrigins.map((value: unknown) => {
    if (typeof value !== "string") throw new Error("playgama-game-origin-invalid");
    const url = new URL(value);
    if (url.protocol !== "https:" || url.origin !== value || url.port ||
      !(url.hostname === "playgama.com" || url.hostname.endsWith(".playgama.com"))) {
      throw new Error("playgama-game-origin-must-match-real-provider-host");
    }
    return value;
  });
  return {projectId: row.projectId, channel: row.channel, gameOrigins};
}

export function assertPlaygamaReleaseConfig(config: PlaygamaConfig): void {
  if (!config.projectId || config.gameOrigins.length === 0) {
    throw new Error("Playgama release blocked: supply the real portal project ID and exact HTTPS game-frame origins from that project. No upload-ready archive was produced.");
  }
}

/** Only the selected Playgama adapter may load; no auto ads, fallback providers or fabricated rewards. */
export function playgamaBridgeConfig(config: PlaygamaConfig) {
  return {
    forciblySetPlatformId: config.channel,
    debug: false,
    sendAnalyticsEvents: false,
    loadingScreenType: "none",
    disableAutoNotifications: true,
    advertisement: {
      interstitial: {disable: false, autoShow: []},
      rewarded: {disable: true},
      banner: {disable: true},
      advancedBanners: {disable: true},
      useBuiltInErrorPopup: false,
      useAdvertisementErrorPopup: false,
    },
  } as const;
}

export function readPlaygamaConfig(): PlaygamaConfig {
  const content = document.querySelector<HTMLMetaElement>('meta[name="playgama-config"]')?.content;
  if (!content) throw new Error("playgama-config-missing");
  return parsePlaygamaConfig(JSON.parse(content));
}
