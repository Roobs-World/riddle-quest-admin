# Android release state — 29 November 2026

The corrected verification APK is installed on the owner's Samsung S22, and an upload-signed Android App Bundle is prepared. **The game is not uploaded to or published on Google Play.**

## Completed

Product source is committed and pushed on `android-expo` at `96819dc052305d6b8e83766593522174dc774fcf`. Hosted Classic is the default playable route after account confirmation and bounded invitation reads. Back retains secondary navigation; offline Back preserves the active puzzle. The loading screen no longer exposes Firebase project details, and the scroll viewport respects system bars.

Seven focused suites passed 84 tests; native TypeScript and modified device-script syntax checks passed. Independent review found no remaining blocker in these changes. Initial entry reads are bounded; already-enqueued durable storage can still finish later.

The [artifact receipt](../evidence/android-reviewed-release-artifacts-2026-11-29.json) records the four-ABI builds, signatures, 16 KB alignment and 160 source-map entries matching committed source:

| Artifact | SHA-256 |
| --- | --- |
| `platforms/native/android/android/app/build/outputs/bundle/release/app-release.aab` | `c704ad4c005f1e0c667674308d5c0fa809f1dc30282b86c192544c835c331495` |
| `platforms/native/android/android/app/build/outputs/apk/verification/app-verification.apk` | `304e5da26710dad64c8229932a42b8f09d9d9b8170ae1dab718db446d1bbb68e` |

Both use package `com.roobsworld.riddlequest`, version 1 / 1.0.0, min SDK 24 and target SDK 36. The AAB uses the new private upload key; the APK uses the existing compatible local signer and disables analytics. Never replace the owner's debug-signed installation with a different signer by clearing its data.

The [physical device receipt](../evidence/android-final-device-2026-11-29.json) verifies the installed APK's read-back hash, branded startup, offline Back, safe-area scrolling and retained unanswered puzzle. The save remains **365 coins and Classic 2/180**. No answers or purchases were entered, no coins were spent, and app data was not cleared. The [real Fast Refresh check](../evidence/android-expo-fast-refresh-2026-11-29.json) retained Auth as module and factory counts rose 1→2; temporary source and device tooling were cleaned up.

Google sign-in is enabled, the upload certificate is registered, and its Android OAuth client matches the package/certificate. See the [configuration receipt](../evidence/android-google-identity-configuration-2026-11-29.json) for the distinct local-debug OAuth warning and pending Play app-signing certificate. [Listing copy](store-listing.md), [image exports and generation prompt](assets/README.md), and the [privacy inventory](../android-privacy-and-data-safety.md) are prepared.

## Remaining release gates

1. The inspected Grindhead Games developer account is restricted. Google requires a replacement identity document, organisation name/address and phone verification, plus trader-status completion. The [identity verification page](https://play.google.com/console/u/0/developers/6506392664615971415/account/issues/4987622986372831372/details) is open for the owner; the console states changes cannot be published until account issues are resolved.
2. Create/verify the intended Riddle Quest Play app and internal-testing release, register the actual Play app-signing certificate, and complete Play-backed account/Google linking, notification, referral and install-referrer acceptance. One final local retry still produced `app-not-recognized`; [bounded server evidence](../evidence/android-reviewed-build-hosted-retry-2026-11-29.json) does not reveal which recognition/package predicate failed. Physical direct hosted gameplay remains unverified because of this gate.
3. Configure and verify Play products, licence testers, backend Play permissions, purchases and restoration. No real purchase was made during these checks.
4. Publish the Android privacy and external account-deletion URLs after operator retention/processing details are confirmed. Complete the actual Android Data safety, content-rating, audience, countries and pricing declarations. No legal declaration or review submission was made by this preparation.

These provider and declaration gates prevent a public release claim; a successful build and local device checks do not replace them.
