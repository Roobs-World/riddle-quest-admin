# Native Android interstitial integration — 6 December 2026

The owner authorized Android AdMob source integration and required release checks after the [bare native baseline](bare-release-reconciliation-2026-12-06.md). This unit adds a native interstitial adapter to `deploy/android`. It does not configure a live AdMob account, publish an app, display a verified live ad, or establish advertising revenue.

## Build modes

| Mode | Selection | SDK and configuration |
| --- | --- | --- |
| Disabled (default) | No property, or `-PriddleQuestAdsMode=disabled` | Compiles `src/adsDisabled`; excludes Google Mobile Ads and UMP dependencies. No consent/ad initialization or request path. Existing Analytics dependencies remain independent. |
| Explicit test | `-PriddleQuestAdsMode=test` | Compiles `src/adsEnabled` with GMA Next-Gen **1.7.0** and UMP **4.0.0**, using Google's official sample app and interstitial identifiers. Allowed for debug/verification only; release preflight rejects it. |
| Production | `-PriddleQuestAdsMode=production` | Requires ignored `android/app/ads.properties`: actual matching-publisher app/unit IDs, `accountApproved=true`, and a recorded `approvedConsentEvidence` reference. Rejects missing configuration and Google's test publisher. Observed identifiers were later saved only in [inactive ignored local configuration](admob-console-identification-2026-12-06.md); all approval assertions remain false. |

`ads.properties.example` and `ads-approval.example.json` document the configuration without providing credentials or pretending approval exists. Production also requires the actual ignored `ads-approval.json` file, matching app/unit IDs, a valid observed UTC timestamp, evidence references and explicit verified account ownership, consent message/flow/privacy-options, audience and Data safety assertions. Missing files, placeholders and mismatched identifiers fail closed. These are operator attestations referring to real review evidence, not a substitute for provider approval. Review target audience, any required child-directed/under-age request settings, the configured UMP message and Data safety disclosures before enabling production. The current disabled default remains appropriate while those facts are unresolved.

From `platforms/native/android/android`, build a disposable verification APK using `./gradlew assembleVerification -PriddleQuestAdsMode=test --offline --no-daemon --console=plain` after resolving pinned dependencies. Omit the property for the SDK-excluded variant. Both use the existing verification/debug certificate and deactivate Analytics; neither is a Play-upload artifact. Strict release signing, Firebase/Google configuration checks and all seven prior native bridges remain intact. No Expo, Firebase native Auth, alternative billing or mediation adapter was added.

## Admission and game boundary

The adapter can preload one interstitial only for the current foreground, verified hosted-solo account. Direct successful `commerce.restore()` must first reconcile purchases with the existing backend; swallowed recovery completion cannot grant admission. Failed purchases, active subscriptions, missing Billing, background transitions, native purchase changes, account changes and leaving hosted solo revoke admission. Every auth emission has a separate lifetime even when the UID is reused.

Entitlement is read through the existing Firestore **Lite** `getDoc`, which reads the backend and fails offline. The owner-only document must contain the exact `userId`, a native `androidProvider`, and explicit `hasPurchasedApp=false` and `hasActiveSubscription=false`. Missing, malformed or true values suppress ads. This intentionally exempts all historical purchasers; it does not mislabel a coin purchase as a specific ad-removal product. `activeSkus=[]` alone is insufficient because the subscription registry preserves unknown legacy entitlements. The raw document is checked again at the result boundary, with a 1.5-second timeout that suppresses rather than grants permission.

The sole show consumer is `HostedGameScreen`'s Continue/Next action **after** `useHostedGame` has confirmed completion with the authoritative backend. It uses an already-preloaded ad; it never starts a load from the result click. Duplicate clicks are disabled. Exact result, component lifetime and auth epoch fence the later continuation. Failure/no-fill callbacks continue the saved result without issuing rewards or repeating completion. There are no ads in active puzzles, races, shop, account, offline play or startup. Offline progress cannot establish server entitlement and is therefore suppressed.

## Consent, presentation and ownership

UMP updates consent on each app/Activity launch (including a preserved native context after task closure), loads a required form and exposes its required privacy-options entry in all 16 supported locales. `canRequestAds()` is checked before initialization, loading and showing. The SDK initializes on a background executor. Manual loading avoids an automatic preload/retry loop and expires a retained ad after five minutes. Opaque session tokens are local admission tokens and are never supplied to Google as account identifiers.

Native foreground, owner epoch and consent gates are rechecked on callbacks. Native ad presentation and Android background state are independent; closing an ad cannot resume a still-backgrounded game. The fullscreen state disables game input and audio through the native wrapper/solo host port. Hardware navigation is blocked while a fullscreen surface owns input. Consent/presentation operation tokens are independent of account tokens, so replacing an account cannot fabricate a form dismissal, and an old UMP callback cannot clear a later surface.

No timer pretends a visible ad or form closed. If a show/form invocation throws after it might have scheduled a surface, a sticky recovery view replaces gameplay with translated guidance. The explicit Close Riddle Quest action removes the Android task; only its actual host-destroy event releases that recovery state. The player then reopens the app. Saved data and sign-in are not cleared. This exceptional path still requires real-device verification.

## Validation and remaining acceptance

The [machine receipt](evidence/admob-native-integration-2026-12-06.json) records source `c59e85513ed8ae165e8941b799183790bf9149b1`, both APK identities and executed checks: **32 suites / 288 tests**, type checking, layout and both native builds passed. Disabled APK: **66,625,797 bytes**, SHA-256 `0c2fa641a25e5129e22bf4c28800f670636de87417071d48b159bcc21d6fc9ce`. Explicit test APK: **70,308,029 bytes**, SHA-256 `80aeb96749be458ca4686bea266003d72bec23609c5735009de5c3cfe716ff9c`. Both verify under the existing debug certificate, ZIP integrity/alignment and all 26 64-bit ELF libraries meet 16 KB alignment. DEX inspection found zero GMA/UMP classes in disabled mode and 248/19 in test mode.

Behavioral tests cover strict entitlement, successful recovery ordering, failure suppression, A→B→A and same-UID epoch retirement, bounded reads, duplicate result actions, actual completion callbacks, result ownership, privacy entry, recovery presentation and independent lifecycle/audio gates. Type checking and native compilation verify the pinned API generation. These local tests use fake native/provider responses; they do not prove real ad fill, UMP form behavior, provider approval or earnings.

Before production: complete the actual AdMob app/unit/message and audience review; supply genuine evidence/configuration; verify UMP accept/decline/privacy changes and no-fill on an authorized device; verify background/foreground, account/purchase changes, repeated levels, native callback retirement and explicit task recovery; validate an actual Play-delivered installation and update Data safety/store disclosures for the enabled variant. Root checked device availability: no attached devices and no configured Android Virtual Devices were present. No device was cleared, installed, or used for paid activity in this unit. No upload or GitHub Actions run occurred.

## Primary API evidence

- [Google GMA Next-Gen setup](https://developers.google.com/admob/android/next-gen/quick-start): current dependency, platform minimums, background initialization and official sample app identifier.
- [Manual interstitial loading](https://developers.google.com/admob/android/next-gen/interstitial/single-load): exact load/show/failure/dismissal API and official test unit identifier.
- [Google UMP integration](https://developers.google.com/admob/android/privacy): 4.0.0, launch updates, required form, `canRequestAds` and privacy options.

The downloaded official Google Maven 1.7.0 AAR and Kotlin compiler confirmed the next-generation namespaces and actual method/property signatures. The existing Analytics advertising-ID helper dependency is not treated as the Mobile Ads SDK.

The enabled SDK manifest adds the normal `READ_BASIC_PHONE_STATE` permission; its data use belongs in the production disclosure review. Advertising-ID and AdServices permissions remain removed. APK comparison also caught Google's library manifest removing `RECEIVE_BOOT_COMPLETED`; the app explicitly preserves this existing notification/work-scheduling permission in both modes. Neither artifact declares an ad auto-initialization provider.
