# Expo Android device acceptance — 2026-11-29

The Expo development client loaded and passed the offline gameplay and persistence checks on the connected Samsung Galaxy S22 (SM-S901U), Android 16/API 36. The standalone Expo-based verification build was restored afterward and launched with Metro stopped. Hosted account confirmation still fails, so online acceptance is incomplete.

## Scope and artifacts

- Branch: `android-expo`, tested source HEAD `997b6d23570e1b35d9c3c19d43b9987b242f8f31`.
- Runtime implementation: `881642595b361b37bb9d5fe977eb551870bcc19d`; subsequent commits before testing changed documentation only.
- Package: `com.roobsworld.riddlequest`, version 1.0.0/code 1.
- Debug APK SHA-256: `099141164c49b7cb9d29eb96929559926d3a663b87a7c2d098dfa0780cfc7790`.
- Standalone APK SHA-256: `10e76c6d554b64934e9c8d7888335adb1fb1699a5e176abb66b297a1ffcea63a`.
- Signing certificate SHA-256: `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`.

Both installations used compatible `adb install -r` updates. No uninstall or app-data clearing was performed. The original save had 300 coins and an active ROME puzzle. Unsubmitted draft letters cleared during the update, as expected for transient state; the puzzle and coins remained intact.

## Physical-device results

| Check | Result | Observed behaviour |
| --- | --- | --- |
| Expo development-client installation | Passed | Debug APK installed at 10:55:30 UTC; custom native development client launched through the debug-only `exp+riddle-quest` scheme. |
| Metro connection and actual rendering | Passed | USB reverse mapped port 8088 to the owned loopback Metro server. Android bundled 1,059 modules in 2,069 ms. The native game rendered with its retained save after dismissing Expo's own first-run developer controls. |
| Save preservation through update | Passed | 300 coins and the original active ROME puzzle remained available in the development build. |
| On-screen typing and backspace | Passed | Slot assertions verified R → RO → R using the game keyboard. |
| Background and resume | Passed | Deliberate Home at 10:58:16 UTC followed by resume at 10:58:20 UTC preserved the draft R, active puzzle and 300 coins. |
| Normal puzzle completion and reward | Passed | ROME solved in one attempt at 10:59:01 UTC. Balance rose from 300 to 365, exactly matching the displayed 65-coin reward; result showed 100 XP. |
| Menu, progress and Daily card | Passed within scope | Menu showed Classic 2/180 and an enabled Daily card dated 2026-11-29. Progress opened and returned to the menu. Daily gameplay was not started. |
| Cold-start progress persistence | Passed | Force-stop at 10:59:58 UTC and a cold Expo launch at 11:00:04 UTC retained 365 coins and Classic 2/180. |
| Preference persistence and restoration | Passed | Reduced motion changed from false to true, survived the cold launch, and was restored to false. The restored value also survived the standalone update. |
| Standalone launch without Metro | Passed | Standalone APK restored at 11:00:51 UTC. Metro was stopped and its port confirmed free before the cold launch at 11:01:00 UTC. Offline menu retained 365 coins and Classic 2/180. |
| Hosted account startup | Failed | UI continued to show “The account could not be confirmed. Try again.” Metro reported `exchangeAndroidAttestation-failed`; no backend or security configuration was changed. |

Gameplay and final standalone screenshots were inspected directly. The game text, answer slots, keyboard and controls rendered; the final standalone menu had no Expo developer overlay.

## Automated tests

The focused run recorded in the [earlier device report](android-expo-connected-device-2026-11-29.md#continuation-at-1015-utc) passed **12 tests across 3 suites**, with 9 tests excluded by the name filter. It covered offline gameplay, storage, lifecycle and startup behaviour using mocked services. It was not repeated because the runtime remained unchanged. The physical-device checks above supply the separate Expo launch and persistence evidence.

## Limits and cleanup

Hosted identity, online gameplay, billing, notifications, referral flows and Play Store release readiness are not established by these offline checks. Daily was inspected on the menu only. No purchase, paid hint/skip, privacy change, notification change, account change, backend change or security bypass occurred. The ordinary solve intentionally advanced the owner's offline save to 365 coins and Classic 2/180.

Metro emitted nonfatal manifest-asset resolution and Babel runtime fallback warnings. The game rendered and the bundle completed. Read-only inspection found no configured Expo icon/font/splash assets requiring that manifest resolution; native launcher assets and bundled game images use separate paths. These warnings do not explain the independent attestation failure.

The installed standalone APK was read back and its SHA-256 matched the artifact above. No target crash-buffer markers were found since 10:55 UTC. The test-owned USB reverse mapping, device XML, temporary screenshots and helpers were removed, and Metro was stopped. The private rollback APK remains available.

Expo's generated `.expo/` device cache is now ignored in the Android platform folder; this change does not alter either APK. Earlier interrupted attempts remain in the [previous report](android-expo-connected-device-2026-11-29.md). Exact observations and final cleanup are recorded in the [sanitized receipt](android-expo-device-acceptance-2026-11-29.json).
