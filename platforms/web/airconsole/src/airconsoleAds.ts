import type {AirConsoleApi} from "./airconsoleApi";
import {AIRCONSOLE_SCREEN} from "./airconsoleApi";

const responseTimeout = 60_000;

/** Screen-owned native breaks; only the provider can confirm completion or no fill. */
export function createAirConsoleAds(api: AirConsoleApi, options: {
  canRequest: () => boolean;
  setPaused: (paused: boolean) => void;
  onFatal: () => void;
}) {
  let disposed = false;
  let retired = false;
  let shown = false;
  let pending: {owns: () => boolean; resolve: () => void; reject: (error: Error) => void; timer: number} | null = null;

  const fail = (reason: string): void => {
    retired = true;
    const operation = pending;
    pending = null;
    if (operation) window.clearTimeout(operation.timer);
    options.setPaused(true);
    options.onFatal();
    operation?.reject(new Error(reason));
  };

  return {
    request(owns: () => boolean): Promise<void> {
      return new Promise((resolve, reject) => {
        if (disposed || retired || pending || shown || !owns() || !options.canRequest() || api.getDeviceId() !== AIRCONSOLE_SCREEN) {
          reject(new Error("airconsole-ad-unavailable"));
          return;
        }
        pending = {owns, resolve, reject, timer: window.setTimeout(() => fail("airconsole-ad-response-timeout"), responseTimeout)};
        options.setPaused(true);
        try {api.showAd();}
        catch {fail("airconsole-ad-send-failed");}
      });
    },
    shown(): void {
      if (disposed) return;
      shown = true;
      if (pending) window.clearTimeout(pending.timer);
      options.setPaused(true);
    },
    completed(wasShown: boolean): void {
      if (disposed || retired || typeof wasShown !== "boolean") return;
      const operation = pending;
      pending = null;
      shown = false;
      if (operation) window.clearTimeout(operation.timer);
      options.setPaused(false);
      if (operation?.owns()) operation.resolve();
      else operation?.reject(new Error("airconsole-ad-owner-changed"));
    },
    dispose(): void {
      disposed = true;
      const operation = pending;
      pending = null;
      if (operation) {
        window.clearTimeout(operation.timer);
        operation.reject(new Error("airconsole-ad-disposed"));
      }
    },
  };
}
