const leases = new Map<symbol, boolean>();
const listeners = new Set<() => void>();

export const isPlatformAudioEnabled = () => [...leases.values()].every(Boolean);
export function subscribeToPlatformAudio(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/** Host mute is separate from the player's persisted preference. */
export function installPlatformAudioOverride(enabled: boolean) {
  const owner = Symbol("platform-audio");
  const publish = () => { for (const listener of listeners) listener(); };
  leases.set(owner, enabled);
  publish();
  return {
    setEnabled(next: boolean) {
      if (!leases.has(owner) || leases.get(owner) === next) return;
      leases.set(owner, next);
      publish();
    },
    dispose() { if (leases.delete(owner)) publish(); },
  };
}
