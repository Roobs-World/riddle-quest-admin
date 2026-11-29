# Android update: partial device acceptance — 29 November 2026

**Historical evidence.** These checks concern the earlier APK built from `23a744064`, before the owner isolated Expo work on the [android-expo mobile branch](https://github.com/Roobs-World/riddle-quest-admin/blob/android-expo/docs/android/expo-branch.md). `main` has returned to its prior bare React Native implementation. This record is preserved as observed and does not verify a new branch build or claim that the pending checks passed.

The existing Expo verification APK installed successfully on the connected **Samsung Galaxy S22 (SM-S901U), Android 16 / API 36**, without clearing app data. Save preservation, touch input, backspace and Home/return passed. Acceptance remains **partial**: an external ADB session opened Chrome during gameplay before the win, menus and cold-launch checks could finish.

## Artifact and installation

The tested artifact is the [previously built APK](android-expo-local-build-2026-11-29.md), source `23a74406443c9b4d4d83c12bf9772dededed51bb`, SHA-256 `fb267be5d7fd161413845b5c00f3dc8126be630f08e96d174be77a1a610de8b2`, 31,651,465 bytes. Package `com.roobsworld.riddlequest`, version code 1 / name 1.0.0 and the existing signing certificate matched the installed app. Its embedded JavaScript rendered without Metro.

Only `adb install -r` was used, at **05:16:39 UTC**, returning **Success**. No uninstall, downgrade flag, data clear or destructive device harness ran. The original first-install timestamp remained unchanged. The prior APK is retained privately at `/tmp/rq-expo-android-pre-update-2026-11-29.apk` for recovery; it is not included in this evidence.

## Observed behavior

| Check | Result |
| --- | --- |
| Existing save after update | Passed: Play offline restored the original 300 coins, ROME clue and empty answer cells. The pre-update baseline was Classic 1/180. |
| Touch keyboard and backspace | Passed: ordinary keys entered ROX; backspace restored RO, with 300 coins unchanged. |
| Home and return | Passed at 06:09:52.728 UTC: the RO draft and 300 coins remained visible when the existing task returned. |
| Hosted connection | Failed visibly with “The account could not be confirmed. Try again.” Retry was not selected. An app-process-only scan found no allowlisted fixed error code; the cause is unproven. |
| Ordinary win and reward | Unverified: the next input batch was interrupted before a game result could be observed. |
| Menus, help and settings | Pending. |
| Cold-launch save recovery | Pending; Home/return does not prove cold-launch persistence. |

At **06:10:00.840 UTC**, ActivityTaskManager recorded an unrelated Chrome VIEW launch from **UID 2000 (ADB shell)**, independent of the test agent's commands. Input stopped immediately and Chrome was left untouched. No resulting win or save state is claimed. Riddle Quest remained present with no new process-exit record. The unrelated destination and page contents were not retained.

An earlier interruption at **05:17:15 UTC** recorded a background `LOW_MEMORY` termination while another app was foreground, rather than an application crash. A secure lockscreen then prevented the 05:25 continuation. Testing resumed at 06:08:57 after the phone was observed unlocked with Riddle Quest already foreground. These observations do not justify claiming a crash regression or a complete device pass.

The [sanitized device receipt](android-expo-device-partial-2026-11-29.json) contains the exact artifact, installation and observation details. Raw local captures and the two test-owned device capture files were removed; no unrelated files were changed. No repository runtime, backend, configuration, security setting, purchase, social send or account deletion was involved. This unit records an already built and installed artifact; it adds no Expo integration and makes no Play Store release claim.
