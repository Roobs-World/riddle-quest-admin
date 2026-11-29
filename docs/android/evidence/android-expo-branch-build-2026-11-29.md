# Expo mobile branch build — 29 November 2026

The `android-expo` branch was created directly from `web` at `c3b74fa3773e635d664b7bed72065585cf9eafd5`. Implementation commit **`881642595b361b37bb9d5fe977eb551870bcc19d`** runs the existing native game through Expo 58, retaining the seven game-owned native integrations and the existing application/signing identity. Root commands now select Android. The [branch guide](../expo-branch.md) describes development and standalone builds.

Both arm64 APK variants were built from this checkout and rebuilt after the development-launch fixes. Their final native diff from `web` is SHA-256 **`bcec0fc49763f85d0449ff7f4eb0a72ba1f5d929c97347738af5924a89f7c5ae`**. That diff was rechecked against the implementation commit after building.

| Artifact | Bytes | SHA-256 |
| --- | ---: | --- |
| Standalone verification APK | 31,651,465 | `10e76c6d554b64934e9c8d7888335adb1fb1699a5e176abb66b297a1ffcea63a` |
| Expo development-client APK | 68,357,700 | `099141164c49b7cb9d29eb96929559926d3a663b87a7c2d098dfa0780cfc7790` |

Outputs are under `platforms/native/android/android/app/build/outputs/apk/{verification,debug}/`. Both signatures verify against the existing certificate. The standalone APK embeds its JavaScript and runs without Metro; it is non-debuggable, disables cleartext and backup, permanently deactivates analytics, and contains no legacy external-storage permissions or development URL scheme. The debug APK includes Expo DevLauncher and requires Metro for game JavaScript. Neither APK is a Play Store release.

Android type checks, Expo public configuration and autolinking checks, platform layout, JSON and whitespace validation passed. The actual root command `EXPO_OFFLINE=1 pnpm start --port 8088` started Metro on `http://localhost:8088`; its status endpoint returned `packager-status:running`. The owned server was then stopped. The shell check did not install or open an app on a device.

Independent review caught and resolved two development-launch issues. The debug manifest now accepts Expo's hostless `exp+riddle-quest` link, and `start` explicitly selects that scheme. The installed CLI's `run:android` does not support `--scheme`, so the Android command uses its supported application-ID option to launch the existing activity explicitly. Both commands advertise loopback, matching the retained local-only HTTP policy. Production race, daily and referral filters remain unchanged. Installed Gradle and Expo source confirm that non-debuggable builds pass `--dev false` and select production bundling even when `NODE_ENV` is unset.

The [sanitized artifact receipt](android-expo-branch-build-2026-11-29.json) records paths, signature checks, source binding and log fingerprints. Firebase/backend/provider code, web adapters, shared game source, dependency lockfile and workspace configuration remain identical to `web`. No new unit tests, physical-device acceptance, backend deployment or store upload were performed for this branch. Earlier APK and phone results on `main` are historical and do not constitute physical acceptance of these new artifacts.
