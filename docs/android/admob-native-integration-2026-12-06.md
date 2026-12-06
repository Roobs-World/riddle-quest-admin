# Native AdMob preparation — 6 December 2026

Android now has a target-owned Google Mobile Ads and UMP integration, with authoritative entitlement checks, a saved single-player result boundary, consent/privacy handling, independent input/audio pause and stale-operation guards. Production configuration remains absent. The default build excludes both advertising SDKs; a separate explicit test build uses Google's sample configuration.

The clean remote-verified receipt head is `18d469645b18ade56717971dfc7ddd390df6c15f`; both APKs were built from committed source `c59e85513ed8ae165e8941b799183790bf9149b1`, after the [bare runtime reconciliation](bare-release-reconciliation-2026-12-06.md). The [immutable target receipt](https://github.com/Roobs-World/riddle-quest-admin/blob/18d469645b18ade56717971dfc7ddd390df6c15f/docs/android/evidence/admob-native-integration-2026-12-06.json), observed at 14:55:18 UTC, records 1,284 tracked inputs and both exact artifacts. Its [target runbook](https://github.com/Roobs-World/riddle-quest-admin/blob/18d469645b18ade56717971dfc7ddd390df6c15f/docs/android/admob-native-integration-2026-12-06.md) describes the configuration and recovery contract.

| Verification APK | Bytes | SHA-256 |
| --- | ---: | --- |
| Default, ads disabled | 66,625,797 | `0c2fa641a25e5129e22bf4c28800f670636de87417071d48b159bcc21d6fc9ce` |
| Explicit Google sample-ID mode | 70,308,029 | `80aeb96749be458ca4686bea266003d72bec23609c5735009de5c3cfe716ff9c` |

Both are development/debug-signed verification artifacts, not Play upload candidates. They passed signature v2, ZIP CRC, 16 KB ZIP alignment and 26 relevant ELF alignment checks across four ABIs. The 32 local suites contain 288 tests, including 27 new behavior cases; types, layout, builds and independent source/artifact review also passed. These use simulated native/provider responses, not actual SDK/device execution.

The explicit test variant contains Google Mobile Ads Next-Gen 1.7.0 and UMP 4.0.0. The default variant contains neither SDK. Both exclude Expo, advertising-ID permission and automatic Mobile Ads initialization. An explicit manifest override preserves notification/work scheduling on reboot; the SDK-enabled variant's `READ_BASIC_PHONE_STATE` permission is disclosed in the receipt. Existing strict signing, account, Billing and notification behavior remains part of the release acceptance work.

No attached device or configured emulator was observed. No APK was installed, no UMP form or test/live ad was shown, and nothing was uploaded or submitted. A sample-ID APK is **test configuration, not verified test-ad delivery**. Actual AdMob app/unit/account and UMP message evidence, audience/Data safety review, device consent/ad/background/recovery checks and Play acceptance remain required. Production configuration rejects missing matching identifiers/approval evidence, and release validation rejects sample IDs. No paid action, device clearing or GitHub Actions occurred.

The subsequent [Google account readback](../common/monetization/evidence/google-setup-followup-2026-12-06.json) found real Android app/interstitial units, which remain private and are not wired into production source. The account is being verified, the app requires review and lacks its store/package association, and the saved European-consent message is an unpublished draft without a privacy URL. This does not change either APK or establish consent completion, approval or serving.
