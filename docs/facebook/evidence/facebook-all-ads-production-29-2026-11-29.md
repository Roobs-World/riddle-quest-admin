# All Facebook ad formats in Production 29 — 29 November 2026

**Rewarded video, interstitials and banners are already implemented and configured in Production 29.** The renewed request to implement all ads did not require another implementation or upload. Fresh focused checks passed; public publication remains blocked by Meta's prerequisites.

## Exact artifact and configured placements

App **1748953042991569**, bundle **30115973488010814**, source **afa778b3e706e868b0685b4614f5b5f9e573d23e**. The accepted ZIP SHA-256 is **5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2**. Its complete bytes were previously matched against the ZIP linked from the exact Production row; see the [production report](facebook-production-version-29-2026-11-29.md) and [receipt](facebook-production-version-29-2026-11-29.json).

Fresh offline inspection found all three non-secret placement IDs in the exact archive's `assets/facebook-DXLSM6ZE.js`, with banner construction compiled as `enabled:true`. The corresponding target configuration is `platforms/web/facebook/.env.facebook:16–22`. The runtime, configuration and backend diff from artifact source to repository HEAD was empty; intervening changes were documentation/evidence.

| Format | Placement ID | Implemented opportunity and safeguards |
| --- | --- | --- |
| Interstitial | `1748953042991569_1765481644672042` | Results only, every third authoritative Classic/Daily win. At least 90 seconds between successful interstitials and after rewarded completion; maximum ten per account visit. Duplicate receipts and dismissed/stale results cannot create another opportunity. [Cadence](../../../platforms/web/facebook/src/FacebookLevelInterstitial.ts), [frequency policy](../../../platforms/web/facebook/src/FacebookInterstitialPolicy.ts), [entry wiring](../../../platforms/web/facebook/src/FacebookPlatformEntry.tsx). |
| Rewarded video | `1748953042991569_1765482768005263` | Explicit extra-attempt action after exhaustion. SDK success precedes the existing server-authoritative continuation claim; cancellation/failure does not claim. An earned claim retains its idempotency request ID across transport retry without another video. The benefit is one extra attempt, not coins. [SDK adapter](../../../platforms/web/facebook/src/FacebookAdsCapability.ts), [continuation](../../../platforms/web/facebook/src/FacebookRewardedContinue.ts), [current-session UI ownership](../../../src/gameplay/hooks/browser/useAttemptRecovery.ts). |
| Banner | `1748953042991569_1831460981407441` | Bottom banner on eligible `online` menu surfaces, with reserved space. Hidden before gameplay/native dialogs and during pause, background or retirement. A failed hide retains the reserved/blocked surface until recovery. Both load and hide APIs must be advertised. [Banner lifecycle](../../../platforms/web/facebook/src/ads/FacebookBanner.ts), [layout](../../../platforms/web/facebook/src/ads/FacebookBannerLayout.tsx). |

All formats require an eligible authenticated 13+ session, advertised host APIs and current server policy. Subscription status is rechecked before acquisition/display. Subscribers suppress all formats; permanent interstitial removal also suppresses banners while leaving voluntary rewarded eligibility separate. Unknown authorization fails closed. [Ad configuration](../../../platforms/web/facebook/src/FacebookAdConfiguration.ts) and the existing [subscription projection reader](../../../platforms/web/facebook/src/ads/FacebookSubscriptionEntitlement.ts) preserve that boundary.

[Foreground ownership](../../../platforms/web/facebook/src/ads/FacebookAdPresentation.ts) invalidates pending preparation after pause/background; an already-admitted native display retains ownership until settlement. [Preparation](../../../platforms/web/facebook/src/ads/FacebookAdPreparation.ts) bounds create/load waits, and the [SDK dialog gate](../../../platforms/web/facebook/src/FacebookSdkDialogGate.ts) prevents overlapping ads, social dialogs and checkouts. The inspection found no missing format or confirmed source defect requiring changes.

## Applicable Meta formats

Fresh official-document reads at **03:05–03:07 UTC** confirmed these three Instant Games formats in Meta's [in-app ads overview](https://developers.facebook.com/documentation/games/monetize/in-app-ads/overview) and [SDK v8 reference](https://developers.facebook.com/documentation/games/sdk-reference/v8.0#ads). **Rewarded interstitial is unsupported**, distinct from ordinary interstitial and rewarded video; no fourth native/Unity format is required for this WEB target. Monetization onboarding, terms, payout setup and placement status remain provider-side requirements.

The [banner guide](https://developers.facebook.com/documentation/games/monetize/in-app-ads/banner-ads) describes declining impressions from April 2026 and no service after **31 March 2027**. The existing adapter contains a **31 March 2027 UTC** cutoff. Standard interstitial and rewarded video remain supported. The [interstitial guide](https://developers.facebook.com/documentation/games/monetize/in-app-ads/interstitial-ads) requires natural breaks and load-before-show, with a 90–120-second puzzle-game recommendation; the existing 90-second policy fits that recommendation. The [rewarded guide](https://developers.facebook.com/documentation/games/monetize/in-app-ads/rewarded-ads) requires an optional offer, an alternative and reward only after successful display completion. Existing continuation/cancellation behavior follows that model. Preloading and daily reward caps are recommendations, not missing integration requirements established by this audit.

The private official-source manifest is `/tmp/rq-facebook-ads-official-manifest-2026-11-29.json`. These documents establish format and integration requirements, not approval or current ad serving for this app.

## Fresh verification and host-evidence limits

The owner-authorized focused run passed **181 tests across nine suites**, zero snapshots, in **0.369 seconds**. Suites covered ad configuration/preparation/capability, expanded banners, interstitial policy/cadence, rewarded continuation, subscription transport and Facebook lifecycle. The retained log is `/tmp/facebook-all-ads-2026-11-29.log`, SHA-256 **7877e37364b965025c98cf068df1c92d32520fe57d139677e4b806da4aa77cc2**. These are local behavior checks, not new live ad-serving or impression evidence.

Executed command, exit **0**; output was redirected to that log:

```bash
pnpm exec jest --runInBand --runTestsByPath \
  platforms/web/facebook/src/__tests__/FacebookAdConfiguration.test.ts \
  platforms/web/facebook/src/__tests__/FacebookAdPreparation.test.ts \
  platforms/web/facebook/src/__tests__/FacebookAdsCapability.test.ts \
  platforms/web/facebook/src/__tests__/FacebookExpandedBanner.test.ts \
  platforms/web/facebook/src/__tests__/FacebookInterstitialPolicy.test.ts \
  platforms/web/facebook/src/__tests__/FacebookLevelInterstitial.test.ts \
  platforms/web/facebook/src/__tests__/FacebookRewardedContinue.test.ts \
  platforms/web/facebook/src/__tests__/FacebookSubscriptionEntitlement.test.ts \
  platforms/web/facebook/src/__tests__/createFacebookLifecycle.test.ts
```

Earlier [desktop version 24](facebook-desktop-ads-save-version-24-2026-11-28.md) observed all three formats, completed rewarded continuation with unchanged coins, and removed a served banner before gameplay. Android [version 22 banner](facebook-android-banner-version-22-2026-11-28.md), [version 22 rewarded cancellation](facebook-android-rewarded-cancel-version-22-2026-11-28.md) and [version 23 interstitial](facebook-android-interstitial-version-23-2026-11-28.md) records retain their narrow scopes. These observations are historical candidate checks, not fresh Production 29 acceptance of every placement, entitlement, no-fill or lifecycle variant. Current ad fill and provider-side placement status cannot be inferred from source or configured IDs.

## Publication state

Fresh Publish-page navigation at **03:06:20.531 UTC** still showed **Unpublished** and **Publish `aria-disabled="true"`**. The associated Instant Games business/partner approval, game-review and data-handling prerequisites remained open. The private receipt SHA-256 is **2db09e518d86b17bfa3247a22e2c72c47b4fcbf0040492149d1479184d53f2e9**. Raw dashboard material remains private. [Submission readiness](facebook-web-submission-readiness-2026-11-29.md) and the [data-handling inventory](facebook-data-handling-inventory-2026-11-29.md) record those independent gates.

This unit made no application, Firebase, provider-server or configuration changes; no duplicate build, upload, Production promotion, review submission or publication occurred. It did not restart account-security recovery. The existing Production assignment and the user's release authorization remain distinct from Meta's blocked public-publication controls.

## Live Audience Network configuration

A read-only inspection in the existing authenticated Chrome session confirmed all three dedicated placements under **RiddleQuest**, property `957348766757902`, in Monetisation Manager. Their displayed IDs matched the configured IDs above.

| Surface | Observation on 29 November 2026 | UTC time |
| --- | --- | --- |
| [Menu banner placement](https://business.facebook.com/pub/property/adspace?business_id=2198725140593714&property_id=957348766757902&ad_space_id=1831460568074149) | Riddle Quest Menu Banner; format Banner; status **Idle** | 03:05:42.754 |
| [Rewarded placement](https://business.facebook.com/pub/property/adspace?business_id=2198725140593714&property_id=957348766757902&ad_space_id=1765482364671970) | Riddle Quest Continue Rewarded; format Rewarded video; status **Idle** | 03:06:06.828 |
| [Interstitial placement](https://business.facebook.com/pub/property/adspace?business_id=2198725140593714&property_id=957348766757902&ad_space_id=1765481081338765) | Riddle Quest Results Interstitial; format Interstitial; status **Idle** | 03:06:14.803 |
| [Instant Games platform](https://business.facebook.com/pub/property/platforms/instant_game?business_id=2198725140593714&property_id=957348766757902) | Riddle Quest; Audience Network status **Requesting ads** | 03:06:35.189 |
| [Issues](https://business.facebook.com/pub/issues?business_id=2198725140593714) | **No issues detected** | 03:06:40.741 |
| [Testing](https://business.facebook.com/pub/testing?business_id=2198725140593714) | **Testing disabled**; no test devices listed | 03:07:14.592 |
| [Payout overview](https://business.facebook.com/pub/payouts/overview?business_id=2198725140593714) | Existing Roobs world Limited payout account labeled **Default**, used by **1 property**; no setup-block alert was displayed | 03:07:41.772 |

The [property overview](https://business.facebook.com/pub/property?business_id=2198725140593714&property_id=957348766757902) showed the three existing ad spaces, one placement in each, and **3 of 4 Ad Spaces**. That is the displayed space allowance, not evidence that a fourth ad format is missing. The property also displayed **Requesting ads**.

**Idle** is retained as the exact placement label. It does not by itself establish that a format is disabled, suspended or failing to fill. The platform's **Requesting ads** status and the issue-free page do not establish impressions, revenue, game-review approval or public availability. The payout observation confirms an existing account and one-property usage only; bank details, tax information and payout eligibility were not inspected. The prior Instant Games in-app-purchase payout requirements remain separate from this Audience Network view.

These are sanitized transcriptions of visible dashboard controls and tables; no raw receipt or receipt hash was generated for this inspection. No placement, testing flag, payout detail, ad policy or security setting was changed. No new ad impression, advertiser click, purchase, message or device test was generated. The owned Chrome tab was closed, browser activity completed, and preexisting tabs and the user's phone state were preserved.
