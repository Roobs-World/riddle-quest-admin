export type AirConsoleApi = {
  onReady?: (code: string) => void;
  onConnect?: (device: number) => void;
  onDisconnect?: (device: number) => void;
  onDeviceStateChange?: (device: number, state?: unknown) => void;
  onPremium?: (device: number) => void;
  onMessage?: (device: number, data: unknown) => void;
  onPause?: () => void;
  onResume?: () => void;
  onAdShow?: () => void;
  onAdComplete?: (shown: boolean) => void;
  onPersistentDataLoaded?: (data: unknown) => void;
  onPersistentDataStored?: (uid: string) => void;
  onSetSafeArea?: (area: {top: number; left: number; bottom: number; right: number}) => void;
  getControllerDeviceIds(): number[];
  getMasterControllerDeviceId(): number | undefined;
  getDeviceId(): number;
  getUID(device?: number): string;
  getLanguage(device?: number): string;
  message(device: number, data: unknown): void;
  requestPersistentData(uids: string[]): void;
  storePersistentData(key: string, value: unknown, uid: string): void;
  showAd(): void;
  setCustomDeviceState(state: unknown): void;
  destroy(): void;
};
type AirConsoleConstructor = new (options: {orientation: "portrait" | "landscape"; setup_document: boolean; silence_inactive_players: boolean}) => AirConsoleApi;
declare global {interface Window {AirConsole?: AirConsoleConstructor;}}
export function createAirConsole(orientation: "portrait" | "landscape"): AirConsoleApi {
  if (!window.AirConsole) throw new Error("airconsole-sdk-unavailable");
  return new window.AirConsole({orientation, setup_document: false, silence_inactive_players: false});
}
export const AIRCONSOLE_SCREEN = 0;
export function record(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}
