# Android connected-device verification — 2026-11-29

Historical attempts before 10:20 UTC. The later [Expo physical-device acceptance](android-expo-device-acceptance-2026-11-29.md) completed the development-client and offline checks after reconnection; hosted account confirmation remains unresolved.

Status: partial. Standalone deployment and save preservation passed, and 12 focused automated tests passed. The latest physical-device continuation stopped when the USB target disconnected before the Expo development-client installation.

- Branch: `android-expo`, HEAD `43611be3a6d4bd2e83ded7bb92ff8e383defdad9`.
- Device: Samsung Galaxy S22 (SM-S901U), Android 16/API 36.
- Installed target: `com.roobsworld.riddlequest`, version 1.0.0/code 1.
- Verification APK SHA-256: `10e76c6d554b64934e9c8d7888335adb1fb1699a5e176abb66b297a1ffcea63a`.
- Debug APK SHA-256: `099141164c49b7cb9d29eb96929559926d3a663b87a7c2d098dfa0780cfc7790`.
- Signer SHA-256: `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.

| Check | Result | Observation |
| --- | --- | --- |
| Target compatibility | passed | Installed and candidate package/version match; certificate SHA-256 matches. Prior APK retained privately. |
| Non-clearing deployment | passed | adb install -r returned Success; no uninstall, downgrade or data clearing. |
| Existing save preservation | passed | Before and after update: 300 coins, same ROME clue, empty unsubmitted answer. |
| Standalone startup | passed | Embedded bundle launched without Metro; offline game rendered. |
| Hosted account startup | failed | Before and after update: The account could not be confirmed. Try again. No retry or backend change performed. |
| Keyboard/backspace, solve/reward | blocked | Guarded R and O inputs sent; resulting slot state not yet verified before target backgrounded. No solve or reward claim. |
| Menu/progress/Daily and reduced-motion | unverified | Not performed during this attempt after foreground changed. Offline help and sound controls are absent from source; do not imply tested. |
| Home/resume and cold-launch persistence | unverified | Not performed during this attempt after foreground changed. |
| Expo development-client entry | unverified | Debug APK not installed; no adb reverse mapping created. |

At 07:53:00 UTC the foreground guard prevented the next action. Read-only activity evidence records target pause at 07:51:58.831 UTC (`userLeaving=true`, `pauseBackTasks`) and stop at 07:51:59.353 UTC. The initiating actor is unknown. This test did not send a Home/Back/force-stop action. At 07:55:08 UTC the target process was still running; the latest exit was PACKAGE UPDATED from the authorized installation. No target crash marker was present since 07:49, and no new LOW_MEMORY exit was recorded. No input was sent outside the target. No debug install or reverse mapping was attempted.

The existing save was preserved through the non-clearing update. No purchases, paid currency spend, privacy changes, notification changes, security bypass, uninstall or data clearing occurred.

The installed base APK was read back at 2026-11-29T07:58:39.038184+00:00 and its SHA-256 exactly matched the verification artifact above. The app remains installed with its save retained; debug was never installed.

Cleanup removed only this test’s device UI XML, temporary final APK hash-check copy and local helper. The private prior-APK rollback remains available. No reverse mapping was created or removed.

## Hosted diagnostic scope

A single bounded read of the existing server logs for 07:49:00–07:53:30 UTC found seven `nonce-mismatch` attestation rejections among 31 entries. Correlation is time-based only; no device identity was retained, so these entries cannot be attributed conclusively to the tested phone. This category also covers a missing decoded nonce and is checked before Play recognition and device integrity. It does not prove that a Store-installation prerequisite caused the observed failure.

Read-only inspection of the client, native bridge, compiled bridge classes and server contract found the issued request-local nonce forwarded unchanged through the classic Integrity API and the exchange. No deterministic client defect or shared-nonce race was established. No speculative encoding change, backend modification, credential change or security bypass was made. Hosted acceptance remains failed with its cause unresolved.

The [sanitized receipt](android-expo-connected-device-2026-11-29.json) records exact artifact and device observations. The owned Metro server was stopped, test-owned raw device captures were removed, and the standalone APK remains installed. The debug APK was not installed and no ADB reverse mapping was created. The private prior-APK rollback remains available. Resume the remaining checks only when the phone is available for uninterrupted testing.

## Continuation at 10:15 UTC

Source HEAD: `25113f0cbfafe5109005d5c4f0f8572e84ac043f`; the runtime and APKs are unchanged from the original verification above.

The connected phone was awake and unlocked at 10:15:54 UTC. The installed standalone app resumed successfully at 10:16:57 UTC. Its fresh baseline at 10:17:00 UTC showed 300 coins, the same ROME clue, and the unsubmitted draft RO retained in the existing process.

The USB target then disappeared before the package safety read and debug installation. ADB reported no connected devices at 10:17:37 UTC and again at 10:18:19 UTC. No debug installation, reverse mapping, data clearing, uninstall, account change or backend change occurred. The user was asked to reconnect USB and keep the phone unlocked. A test-owned UI XML file may remain on the disconnected device; its cleanup awaits reconnection.

Metro started successfully on port 8088 and returned `packager-status:running`. It received no verified physical-device bundle request and was stopped after the disconnect; the port was confirmed free. Expo development-client entry and the remaining physical gameplay/persistence checks are still unverified.

The following focused automated command ran from the repository root:

```bash
pnpm --filter @riddle-quest/android test --runInBand --runTestsByPath src/__tests__/SoloPlayableApp.test.tsx src/__tests__/androidSdkPort.test.ts src/__tests__/androidApp.test.tsx --testNamePattern='SoloPlayableApp|createAndroidSdkPort|connects on launch|offers offline play|reports a provisioning failure'
```

Result: **3 suites passed, 12 tests passed, 9 tests excluded by the name filter**, exit 0. Coverage includes offline startup, keyboard solve and saved progress, wrong-guess retention, saved Daily restoration, mocked storage, lifecycle callbacks, hosted startup routing, offline fallback and provisioning-error presentation. These tests use in-memory storage and fake services. They do not establish Expo native registration, development-client launch, real hosted connectivity or physical-device acceptance.
