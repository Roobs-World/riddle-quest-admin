# AdMob identification and inactive configuration — 6 December 2026

Recorded at 15:05:43 UTC from the root coordinator's authenticated Chrome observations. This worker did not open the console. The existing Android app and interstitial unit were identified; their identifiers are retained only in ignored local files and are omitted from this document.

The [sanitized machine receipt](evidence/admob-console-identification-2026-12-06.json) records the inactive state and unchanged APK hashes.

## Observed provider state

- Account verification remains in progress; approval was not established.
- The existing app requires review and displays limited serving. No store link or package identifier was present in the observed AdMob record, so it is not yet verified as the published `com.roobsworld.riddlequest` app.
- One European consent message draft exists for the app. It is unpublished, English-only, with the refusal option enabled for all regions. The privacy-policy URL is still missing.
- Published UMP configuration, audience/vendor settings, Data safety review, actual device consent behavior and real ad display remain unverified. Identifying a unit is not proof that it can serve ads.

## Local action and unchanged release boundary

The actual observed app and interstitial identifiers were saved in `platforms/native/android/android/app/ads.properties` and its incomplete `ads-approval.json`. Both files are ignored by Git, have mode `0600`, and are outside the tracked source/artifact manifests. `accountApproved=false`; all seven approval assertions remain false. The approval timestamp and evidence references remain empty. No production mode was selected and `ads.gradle` still defaults to `disabled`; the source production gate rejects this incomplete record before initialization or packaging.

No runtime/build source, Gradle property, SDK dependency, live backend or console configuration changed. No build, test, device action, upload, UMP publication or ad request was performed for this identification step. The [sealed disabled and explicit-test APKs](evidence/admob-native-integration-2026-12-06.json) remain byte-for-byte unchanged.

## Privacy wording and unresolved precision

The [Android privacy draft](android-privacy-and-data-safety.md#advertising-wording-for-an-enabled-android-release-draft) contains proposed advertising wording grounded in the actual adapter and Google's current disclosure guidance. The native adapter passes only app/unit configuration to Google; account eligibility checks and opaque owner tokens remain local to the game. It adds no custom targeting, game-profile, guess, purchase-token or referral-token parameters. UMP consent and the optional Firebase Analytics choice are separate.

Avoid a blanket promise that an advertising-enabled release collects no identifiers, uses no third-party advertising, or cannot process approximate location. The sealed manifests exclude Android advertising-ID and AdServices permissions; this does not establish that app set IDs or other SDK identifiers are absent. Actual device behavior still needs verification. It requests neither coarse nor fine location permission, but IP-derived general location is a different data path.

The [current Google Next-Gen data disclosure page](https://developers.google.com/admob/android/next-gen/privacy/play-data-disclosure) describes IP/location, interaction, diagnostic and identifier categories, but currently labels its covered version `25.5.0`, inconsistent with the official Next-Gen quick-start dependency and this pinned `1.7.0` artifact. Treat the categories as current vendor guidance, not a version-exact certification of the sealed APK. Confirm the final vendor/audience settings and data declarations before production approval. Retention durations, vendor list, personalization scope, international-transfer terms and actual published privacy URL must come from the operator's final configuration rather than guessed values.
