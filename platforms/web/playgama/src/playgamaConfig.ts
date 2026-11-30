export type PlaygamaConfig = Readonly<{
  projectId: string | null;
  channel: "playgama" | "playgama_sandbox";
}>;

export function parsePlaygamaConfig(value: unknown): PlaygamaConfig {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("playgama-config-invalid");
  const row = value as Record<string, unknown>;
  if (Object.keys(row).sort().join(",") !== "channel,projectId" ||
    (row.projectId !== null && (typeof row.projectId !== "string" || !/^[A-Za-z0-9_-]{1,120}$/u.test(row.projectId))) ||
    (row.channel !== "playgama" && row.channel !== "playgama_sandbox")) {
    throw new Error("playgama-config-invalid");
  }
  return {projectId: row.projectId, channel: row.channel};
}

export function assertPlaygamaReleaseConfig(config: PlaygamaConfig): void {
  if (!config.projectId) {
    throw new Error("Playgama release blocked: supply the real portal project ID for the release receipt. No upload-ready archive was produced.");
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
