# Bare Android release baseline — 6 December 2026

The Android deployment branch now uses the bare React Native bootstrap while preserving its newer strict signing guard, reusable Firebase Auth and navigation fixes. The historical Expo AAB remains historical evidence. This unit does not include Google Mobile Ads, an upload-signed release or Play acceptance.

The target branch is clean and remote-verified at `9a3c509b38fc710c42121d413b9216c0b31eb1bc`; source-equivalent revision `b47ead28253da30b6a9fb57da5b187e990725881`. The [immutable target receipt](https://github.com/Roobs-World/riddle-quest-admin/blob/9a3c509b38fc710c42121d413b9216c0b31eb1bc/docs/android/evidence/bare-release-reconciliation-2026-12-06.json) records the observation at 14:24:55 UTC and [implementation detail](https://github.com/Roobs-World/riddle-quest-admin/blob/9a3c509b38fc710c42121d413b9216c0b31eb1bc/docs/android/bare-release-reconciliation-2026-12-06.md).

- Only the Android dependency importer changed: 142 unused Expo package/snapshot entries removed; no added or upgraded package.
- Native TypeScript/layout checks and 29 suites containing 261 tests passed.
- The four-ABI verification APK is 66,603,429 bytes, SHA-256 `fce2aa3e23b25de055b3bc66b2e8bfc3abd0774c1a3d71ab5896b8cad90d8994`. Signature v2, ZIP CRC, 16 KB ZIP alignment and 26 relevant ELF alignment checks passed. It uses the existing development/debug signer, not an upload key.
- The build preceded the source commit; all 1,268 captured source/configuration/dependency inputs remained unchanged and matched the committed equivalent. This is not a claim that Gradle ran after the commit.
- No Expo runtime or Google Mobile Ads SDK is present. Analytics is deactivated, cleartext is blocked and the advertising-ID permission is absent. Inherited Analytics identifier helpers are documented in the target receipt and are not an AdMob implementation.

No device installation/execution, AAB, Play upload, review acceptance or GitHub Actions occurred. The strict signing check correctly refuses a production release without the private upload configuration; its debug-signed verification APK is not a release substitute. Native AdMob integration and its actual consent/device/approval evidence are a separate subsequent unit.
