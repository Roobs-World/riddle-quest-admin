import {connectRealtime, disconnectRealtime, getWebViewMode, isRealtimeConnected} from "@devvit/web/client";
import {createRedditLiveSignals} from "./createRedditLiveSignals";

/** One SDK channel shared by mounted observers, released after the last observer leaves. */
export const observeRedditLiveRace = createRedditLiveSignals({
  connect: options => {connectRealtime(options);},
  disconnect: disconnectRealtime,
  isConnected: isRealtimeConnected,
  isVisible: () => document.visibilityState === "visible" && getWebViewMode() === "expanded",
  onVisibilityChange(callback) {
    document.addEventListener("visibilitychange", callback);
    window.addEventListener("focus", callback);
    window.addEventListener("online", callback);
    return () => {
      document.removeEventListener("visibilitychange", callback);
      window.removeEventListener("focus", callback);
      window.removeEventListener("online", callback);
    };
  },
});
