# Expo Android local build — 29 November 2026

**Historical evidence.** This record describes the earlier Expo integration at `23a744064` and its artifact. The owner subsequently required mobile work to live on a separate branch; `main` has returned to its prior bare React Native implementation. Current Expo work and instructions are in the [android-expo branch guide](https://github.com/Roobs-World/riddle-quest-admin/blob/android-expo/docs/android/expo-branch.md). The source binding, commands and hashes below retain their original historical scope and do not identify the new branch's build.

The owner's requested Expo Android integration preserves the existing native game, application ID, signing key, Firebase configuration and seven game-owned native packages. Expo 58 modules, autolinking, activity/application lifecycle, Metro, Babel and the Expo CLI embedded-bundle command are wired into the checked-in Android project. No EAS service, iOS project, WebView game wrapper or backend deployment was added.

## Verified artifact

| Property | Value |
| --- | --- |
| APK | `platforms/native/android/android/app/build/outputs/apk/verification/app-verification.apk` |
| SHA-256 | `fb267be5d7fd161413845b5c00f3dc8126be630f08e96d174be77a1a610de8b2` |
| Size | 31,651,465 bytes |
| Package / version | `com.roobsworld.riddlequest` / code 1 / name 1.0.0 |
| ABI | `arm64-v8a` |
| Signing certificate SHA-256 | `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` |
| Embedded JavaScript SHA-256 | `09ce0d8d80b986b33a6cbca27ab1407ae36a50a4b2a44b8ecfab7dee58603744` |
| Source base | `1bd0c20d7667fced21b182797428af94fdcf9602` |
| Native diff from that base, SHA-256 | `2ed4d834fb6b552638be7a47c9738cd69fa40a0136fccb614cbe11ba6bd850a0` |

The local `assembleVerification -PreactNativeArchitectures=arm64-v8a` build completed, including the Expo embedded JavaScript bundle and native compilation. The APK contains its JavaScript and runs without Metro. At **05:09:28 UTC**, APK signature and packaged-manifest inspection confirmed non-debuggable, cleartext disabled, backup disabled, analytics permanently deactivated, and no inherited legacy external-storage permissions. It uses the existing debug signing certificate and is a local test APK, not a Play Store release.

The [sanitized build receipt](android-expo-local-build-2026-11-29.json) records these properties. It binds the build to the base plus native source diff; documentation changes are outside that native diff.

## Validation and compatibility

Android type checks and **38 focused tests across 4 suites** passed. Independent source review checked the installed Expo 58 factory/delegate APIs, the `main` component registration, preservation of all seven native packages and notification restoration, game deep links, and the Metro shared-source aliases and singleton React/Firebase resolution. The packaged manifest independently confirms the verification variant's security and analytics settings. Firebase, provider server modules, hosted configuration and the dependency lockfile were unchanged.

Expo 58's compatibility matrix lists AsyncStorage 2.2.0; the existing **3.1.1** was retained. Its native TurboModule, codegen, Room and KSP compilation succeeded. The Kotlin declaration now matches the effective Expo-selected **2.2.10**, selecting KSP **2.2.10-2.0.2**. React 19.3.1 and React Native 0.88.1 remain unchanged. Compile success does not replace physical save/persistence testing.

The build log is `/tmp/rq-expo-android-verification-build-2026-11-29.log`. Device installation and gameplay acceptance are separate: use the [non-clearing device procedure](../android-google-play-operations.md#local-verification), preserve the installed save, and record hosted versus offline results independently. The subsequent [partial device acceptance](android-expo-device-partial-2026-11-29.md) confirms installation, save preservation, keyboard and Home/return checks, with hosted connection and remaining acceptance unresolved. No complete device pass or Play Store submission is claimed.
