# Expo Android branch

`android-expo` starts directly from `web` at `c3b74fa3773e635d664b7bed72065585cf9eafd5`. The owner's “bwe” reference is interpreted as `web`; no branch named `bwe` existed locally or on origin when this checkout was created. This branch runs the existing native Android game through Expo 58 and React Native 0.88.1. The game uses native screens and the shared gameplay controllers.

## Run locally

Use Node and pnpm versions from the root `package.json`, a JDK supported by the checked-in Gradle project, and the Android SDK. Set `ANDROID_HOME` to the local SDK directory or configure `platforms/native/android/android/local.properties`. Keep machine paths and signing credentials out of Git.

From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm android
```

`pnpm android` invokes `expo run:android` in `platforms/native/android`, building and launching the development client on a selected emulator or USB-connected device by its existing application ID. Both commands use the checked-in Android project and a loopback Metro address, preserving the app's HTTP restrictions. `pnpm start` selects the debug-only `exp+riddle-quest` scheme.

On subsequent starts, reconnect the device, forward Metro's port and start Expo for the installed development client:

```bash
adb reverse tcp:8081 tcp:8081
pnpm start
```

For multiple devices, select the intended serial with `adb -s SERIAL reverse tcp:8081 tcp:8081`. If a different Metro port is requested, forward that port instead. A physical device needs the USB connection and reverse mapping; the loopback URL is not a wireless LAN address.

The app requires a custom native development build. Expo Go cannot supply its Google credentials, avatar picker, Play Billing, notifications, Play Integrity, Install Referrer and analytics bridges. Do not run `expo prebuild --clean`: the native project contains those game-owned integrations.

## Build without installing

```bash
pnpm build
```

The default root build now creates the Android verification APK. It does not invoke a web release or Firebase build. Target-specific web scripts remain available explicitly.

The verification variant embeds JavaScript and assets, uses the existing debug signing certificate, retains `com.roobsworld.riddlequest`, and permanently disables native analytics. It runs without Metro. Its output is:

```text
platforms/native/android/android/app/build/outputs/apk/verification/app-verification.apk
```

For an arm64-only local build:

```bash
cd platforms/native/android/android
NODE_ENV=production ./gradlew assembleVerification -PreactNativeArchitectures=arm64-v8a
```

The verification APK is a local build, not a Play Store release. Production AAB signing, versioning, Play Console setup and account requirements remain in the [Google Play operations guide](android-google-play-operations.md). Hosted connectivity and offline gameplay need separate acceptance; a successful build does not establish Play Integrity, Google account linking or purchase readiness.

## Ownership and verification

The [branch build evidence](evidence/android-expo-branch-build-2026-11-29.md) records the two APKs, Expo startup check and source review. [Physical-device acceptance](evidence/android-expo-device-acceptance-2026-11-29.md) confirms real Expo development-client entry, offline gameplay, reward accounting, background/resume and cold save persistence on the Samsung Galaxy S22; 12 focused automated tests also passed. The standalone build was restored and verified without Metro, retaining 365 coins and Classic 2/180 after a normal test solve. Hosted account confirmation still fails, so online acceptance remains incomplete.

The subsequent [hosted connection investigation](evidence/android-expo-hosted-fixes-2026-11-29.md) fixes an Auth initialization collision during Fast Refresh. Its replacement APK is installed with its hash verified, 29 focused tests and native types passed, and the offline menu again shows 365 coins and Classic 2/180. A separate server nonce-padding fix passed 12 tests and was deployed in both regions; temporary diagnostics are removed. The fresh hosted Retry now fails at `app-not-recognized`, which covers either Play recognition or an app-integrity package mismatch. The raw Google verdict is not known. At that point hosted account acceptance and a physical Fast Refresh retest remained outstanding; the [sanitized post-fix receipt](evidence/android-expo-post-nonce-fix-2026-11-29.json) records the current evidence.

Separately, the inspected Grindhead Games Play Console account has publishing disabled pending developer verification, with trader-status action also required; Riddle Quest was not listed there. Other selectable accounts were not inspected. This account-level block does not identify the cause of the attestation predicate failure.

Expo's entry registration, Metro/Babel configuration, Android autolinking and lifecycle hooks live in `platforms/native/android`. Firebase configuration, web adapters, shared game rules and the dependency lockfile are retained from the base branch. The reviewed Android server nonce fix is synchronized from `main`; the Expo conversion stays on this mobile branch. Expo and its development-client dependencies were already present in the base; this conversion wires them into the native application.

Keep commits on `android-expo` and push to `origin/android-expo`. Existing work on other branches is separate. Tests and device installation require the owner's applicable authorization. Device harnesses in this repository clear app data and can uninstall incompatible packages; use them only with disposable test installations. Preserve saved data when updating an owner's phone.

## Release preparation on 29 November

The [Google identity configuration receipt](evidence/android-google-identity-configuration-2026-11-29.json) records the enabled Google provider, registered upload certificate and matching public OAuth clients. Release builds now fail without a distinct upload key and valid production identity configuration; the verification build remains compatible with the owner's existing debug-signed installation.

The startup/navigation change in `96819dc05` opens hosted Classic directly after account confirmation and bounded initial-entry reads, retains invitation/referral precedence, removes Firebase details from the loading screen, keeps offline Back within local play, and fixes the safe-area viewport while scrolling. Seven focused suites passed 84 tests, native TypeScript passed, and modified device helpers passed syntax checks. This restores the entry route; it is not a claim of exact web/native visual parity or successful production account acceptance.

See the [store-listing draft](release/store-listing.md) and [asset inventory](release/assets/README.md) for submission preparation. Google Play publishing remains blocked in the inspected developer account pending owner verification.

The [physical Fast Refresh receipt](evidence/android-expo-fast-refresh-2026-11-29.json) now passes on the connected Samsung SM-S901U/API 36: module and factory counters both increased from 1 to 2 within the same runtime, the Auth instance was retained, and the exact source was restored after the temporary probe. The [reviewed artifact receipt](evidence/android-reviewed-release-artifacts-2026-11-29.json) verifies both rebuilt packages against committed product source, their signatures, configured Google client and 16 KB alignment.

The [final physical-device receipt](evidence/android-final-device-2026-11-29.json) verifies the updated APK by read-back hash, fixed offline Back and safe-area scrolling, and unchanged 365 coins / Classic 2/180. The phone remains on its unanswered puzzle. See the [current release state](release/readiness-2026-11-29.md) for completed work and the remaining Play/provider/public-notice gates.
