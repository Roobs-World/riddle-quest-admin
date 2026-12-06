# Bare Android release reconciliation — 6 December 2026

The owner requested a bare React Native Android baseline before adding AdMob. This unit reconciles only Android bootstrap, build configuration and its dependency graph on `deploy/android`; it adds no advertising SDK, changes no live configuration and makes no upload. The existing `android-expo` and `android-react-native` worktrees, signing material and historical evidence remain intact.

The reviewed source is committed as `b47ead28253da30b6a9fb57da5b187e990725881`. The [dated verification receipt](evidence/bare-release-reconciliation-2026-12-06.json) records the APK, toolchain, individual checks and source hashes. The build ran before that commit; all **1,268 captured tracked source/configuration inputs** were confirmed unchanged and committed equivalently. The receipt does not claim a post-commit build.

## Preserved target behavior

The deployment branch started at `5e6b1fcfe0ddb8fb1fba57f1b80f139b0e5031a6`. Eight isolated bootstrap files were restored from reviewed main revision `66ef5b23aa7b349cbfd8def0c3e910e609a3e37f`: activity/application, debug manifest, Gradle settings, app registration, Babel, JavaScript entry and Metro. `RiddleQuest` now matches across AppRegistry, app.json and MainActivity. All seven native packages and notification restoration remain registered.

The app Gradle change removes only five Expo entry/CLI/bundling settings; root Gradle removes only the Expo plugin. Kotlin remains **2.2.10** and React Native remains **0.88.1**. The main manifest's defensive permission removals, shared-source/config bundle cache inputs, application ID, signing configuration and verification variant are preserved.

In particular, this retains:

- `aefdfe9f7`: required private upload credentials, debug-key/certificate rejection, the debug-signed verification variant and Firebase/OAuth release validation. Main's older debug-signing release fallback was not copied.
- `8945878bc`: reuse of initialized Firebase Auth and persisted sessions.
- `96819dc05`: direct puzzle startup, secondary navigation and their native checks.

No shared game, backend, web target, native gameplay/auth/navigation source or root package scripts were changed. This is a scoped port, not a branch merge or reset.

## Dependency review

Only Android's `expo`, `expo-dev-client` and `babel-preset-expo` declarations were removed. Offline lock regeneration changed only its importer: **142 unreferenced package entries and 142 snapshots removed, zero packages/snapshots added or changed**. Every other importer and the lockfile's first YAML document remained unchanged. Root/Android installation used the frozen lock, scripts disabled and the existing cache: **939 packages reused, zero downloads**.

## Local verification

The owner explicitly authorized required release checks. Native TypeScript and platform layout passed, as did **29 Android suites / 261 tests**. The tests cover the existing hosted/offline UI, authentication, entries, game flow, purchases, races, notifications and recovery using their local test dependencies; they do not prove Google Play service acceptance.

`./gradlew assembleVerification --offline --no-daemon --console=plain` succeeded in 59 seconds with 157 tasks executed. This produces a standalone verification APK with embedded Hermes JavaScript and all four configured architectures. Its signer is the existing debug certificate, not an upload key:

- APK: `platforms/native/android/android/app/build/outputs/apk/verification/app-verification.apk`.
- Size: **66,603,429 bytes**; SHA-256 `fce2aa3e23b25de055b3bc66b2e8bfc3abd0774c1a3d71ab5896b8cad90d8994`.
- Package `com.roobsworld.riddlequest`, version **1 / 1.0.0**, minimum SDK **24**, target SDK **36**, compile SDK **37**.
- Architectures: arm64-v8a, armeabi-v7a, x86 and x86_64.
- APK v2 signature verified; certificate SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`, matching the checked-in development key.
- CRC and 16 KB ZIP alignment passed. All **26 packaged 64-bit ELF libraries** have load-segment alignment of at least **16,384 bytes**.

Merged-manifest inspection confirms cleartext traffic disabled, analytics collection permanently deactivated for this variant, no debug flag, and no advertising-ID or external-storage permissions. DEX inspection found no Expo classes. Five pre-existing `ads.identifier` helper classes remain through Firebase Analytics; there are no other Google Mobile Ads classes and no AdMob SDK was introduced. The embedded Hermes bundle SHA-256 is `dc29f8da68eda907f6b2f81e3c98ac907726f176e9265824c8e771db8288839d`.

The unchanged Google Play configuration validator passed using the checked-in public example. The upload-signing validator correctly rejected missing private credentials in this isolated checkout. No private credentials were copied, generated or printed, and no upload-signed AAB was built. Input validation passing does not establish Play Console linkage, registered signing certificates or real provider service access.

The build reports existing React Native/native-module and Gradle API deprecation warnings, including Gradle 10 compatibility warnings. The workspace also reports the existing Firebase Functions Node 22 engine warning when using Node 24 for native commands; no Functions build or deployment ran.

## Remaining work

The APK has not been installed or executed on a device in this unit. Historical Expo device results do not transfer to it. A compatible, non-clearing device update must be verified separately; the existing destructive device harness is only for disposable installations. Real Play Integrity, Google linking, Billing, FCM, install-referrer handoff, store declarations and release publication remain separate gates.

AdMob configuration, consent, lifecycle, placement and release verification are the next distinct implementation unit. This baseline provides no ad delivery or advertising revenue claim. Preserve its exact provenance when preparing that follow-up.
