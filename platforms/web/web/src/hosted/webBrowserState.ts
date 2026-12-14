import {clearBrowserPlayerState} from "../../../../../src/settings/browser/playerPreferences";

/** Guest saves, account projections, deletion epochs and checkout retry IDs have independent lifetimes. */
export function clearWebBrowserPlayerState(): void {
  const preserve = new Set<string>(["riddle-quest:web:save:v1"]);
  for (const storage of [localStorage, sessionStorage]) {
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (key?.startsWith("riddle-quest:web:") || key?.startsWith("riddle-quest:hosted:")) preserve.add(key);
    }
  }
  clearBrowserPlayerState([...preserve]);
}

export function removeDeletedWebProjection(uid: string, generation: number): void {
  const prefix = `riddle-quest:hosted:${uid}:${generation}:`;
  localStorage.removeItem(`${prefix}preferences`); localStorage.removeItem(`${prefix}player`);
  for (const key of Object.keys(localStorage)) if (key.startsWith(`riddle-quest:web:checkout:${uid}:${generation}:`)) localStorage.removeItem(key);
}
