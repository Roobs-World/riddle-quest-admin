import {PLAYER_PREFERENCE_STORAGE_KEYS, applyPlayerPreferences} from "../../../../../src/settings/browser/playerPreferences";
import type {PlatformPreferences} from "../../../../../src/platform/contracts/capabilities";

/** GamePix synchronization requires known-key access; never enumerate or clear its storage. */
export function restoreGamePixPreferences(preferences: PlatformPreferences) {
  for (const key of Object.values(PLAYER_PREFERENCE_STORAGE_KEYS)) window.localStorage.removeItem(key);
  applyPlayerPreferences({muted: false, reducedMotion: false, onboardingComplete: false, presenceEnabled: false,
    ...preferences, notificationsEnabled: false});
}
