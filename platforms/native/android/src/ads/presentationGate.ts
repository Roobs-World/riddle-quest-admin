/** A native fullscreen surface is independent of Android foreground state. */
export function createPresentationGate() {
  let blocked = false;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => blocked,
    subscribe(listener: () => void) {listeners.add(listener); return () => {listeners.delete(listener);};},
    set(block: boolean) {if (block === blocked) return; blocked = block; for (const listener of listeners) listener();},
  };
}
export type PresentationGate = ReturnType<typeof createPresentationGate>;
