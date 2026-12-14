import {isRedditLiveRefresh, REDDIT_LIVE_REFRESH_CHANNEL} from "../shared/redditRealtime";

type Listener = {onChange: () => void; onStatus: (connected: boolean) => void};
type ConnectionOptions = {channel: string; onConnect: () => void; onDisconnect: () => void; onMessage: (message: unknown) => void};

/** Realtime is a public wake-up hint. Every useful read still uses authenticated game authority. */
export function createRedditLiveSignals(provider: {
  connect(options: ConnectionOptions): void;
  disconnect(channel: string): void;
  isConnected(channel: string): boolean;
  isVisible(): boolean;
  onVisibilityChange(callback: () => void): () => void;
}) {
  const listeners = new Set<Listener>();
  let generation = 0;
  let started = false;
  let removeVisibility: (() => void) | undefined;
  const notify = (callback: (listener: Listener) => void) => {
    for (const listener of listeners) {try {callback(listener);} catch { /* One retired consumer cannot stop other observers. */ }}
  };
  const stop = () => {
    const hadConnection = started;
    started = false;
    generation++;
    if (hadConnection) {
      try {provider.disconnect(REDDIT_LIVE_REFRESH_CHANNEL);} catch { /* Polling remains available. */ }
      notify(listener => listener.onStatus(false));
    }
  };
  const start = () => {
    if (started || listeners.size === 0 || !provider.isVisible()) return;
    started = true;
    const lease = ++generation;
    const current = () => started && lease === generation && provider.isVisible();
    try {
      provider.connect({
        channel: REDDIT_LIVE_REFRESH_CHANNEL,
        onConnect: () => {if (current()) notify(listener => {listener.onStatus(true); listener.onChange();});},
        onDisconnect: () => {if (current()) notify(listener => listener.onStatus(false));},
        onMessage: message => {if (current() && isRedditLiveRefresh(message)) notify(listener => listener.onChange());},
      });
      if (current()) notify(listener => listener.onStatus(provider.isConnected(REDDIT_LIVE_REFRESH_CHANNEL)));
    } catch {stop();}
  };
  return (ticketId: string, onChange: () => void, onStatus: (connected: boolean) => void): (() => void) => {
    if (!/^[a-f0-9]{64}$/.test(ticketId)) {onStatus(false); return () => undefined;}
    const listener = {onChange, onStatus};
    listeners.add(listener);
    onStatus(false);
    if (!removeVisibility) {
      removeVisibility = provider.onVisibilityChange(() => {
        if (!provider.isVisible()) stop();
        else {
          if (started && !provider.isConnected(REDDIT_LIVE_REFRESH_CHANNEL)) stop();
          start();
        }
      });
    }
    if (started) {
      try {onStatus(provider.isConnected(REDDIT_LIVE_REFRESH_CHANNEL));} catch {onStatus(false);}
    } else start();
    return () => {
      if (!listeners.delete(listener)) return;
      if (listeners.size === 0) {
        removeVisibility?.();
        removeVisibility = undefined;
        stop();
      }
    };
  };
}
