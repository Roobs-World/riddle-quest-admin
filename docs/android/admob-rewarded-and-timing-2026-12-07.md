# AdMob ad timing and server-verified rewarded continue — 7 December 2026

The owner asked on 7 December 2026 that AdMob work correctly on Android, with rewarded and interstitial ads shown at the correct time. They chose a server-verified rewarded continue, the Facebook frequency rule for interstitials, and authorized deploying the new backend endpoint. This unit builds on the [6 December native integration](admob-native-integration-2026-12-06.md). It does not configure a live AdMob account, publish an app or establish revenue.

## When ads appear

| Ad | When it can appear | Never |
| --- | --- | --- |
| Interstitial | Only after the player taps Continue/Next on a confirmed result screen, using an ad already preloaded during the puzzle. At least **90 seconds** after the previous one, at most **10 per app session**, and not within **90 seconds** of a rewarded video. | Startup, active puzzles, races, shop, account screens, offline play, purchasers and Premium subscribers |
| Rewarded | Only when the player has run out of attempts and taps **Watch an ad to continue**, shown beside the existing coin continue. It grants the same single extra attempt per riddle, for 0 coins. | Automatically, more than once per riddle, or without Google's signed verification |

Before this unit, Android showed an interstitial after every completed riddle: each dismissal preloaded the next ad and nothing limited frequency. The rule now lives once in `src/commerce/ads/interstitialFrequency.ts` and is shared by the Facebook and Android adapters; the Facebook values are unchanged. Only displayed impressions (`dismissed`) start the cooldown; no-fill or failure does not. An unreadable clock suppresses interstitials.

The rewarded button appears only when a rewarded unit is configured, UMP allows requesting ads, and the account passes the same server entitlement check as interstitials (non-purchaser, non-Premium). The video starts loading when the player runs out of attempts; a tap during loading waits for that load.

## Server-side verification

1. Native code creates a nonce, `rv-` plus a `SecureRandom` UUID, and sets it as AdMob server-side-verification `custom_data`. The SSV `user_id` is left empty: **no account identifier is sent to Google**.
2. After the reward, Google calls `admobRewardedVerification` (europe-west1). It verifies the ECDSA signature against [Google's published keys](https://www.gstatic.com/admob/reward/verifier-keys.json), checks that the ad unit is in `ADMOB_REWARDED_AD_UNIT_IDS` and that the timestamp is within one hour, then records `admobRewardVerifications/{sha256(nonce)}` with transaction ID, unit, timestamps and an `expireAt` one week later. No account data is stored there. Unsigned or forged requests get 400. Signed callbacks for other units, such as the console's URL check, get 200 without a record.
3. The app calls `claimAndroidRewardedContinue` with the nonce and riddle session, retrying for about 15 seconds while the callback arrives. The callable requires an Android account and the matching owner. In a transaction it binds the nonce to one `(uid, mode, riddle, session)` hash: a different riddle or player is rejected. It then calls the shared `grantAuthoritativeContinue` with funding `admob-rewarded`, using the nonce as the idempotency key.
4. A watched video is kept for its riddle, so a network failure never makes the player watch again. A closed-early video (`dismissed` without the reward callback) grants nothing.

Google's sample rewarded unit in explicit test builds plays videos but cannot produce a verified grant, because SSV is configured per real unit. Verify the full grant with the real rewarded unit and a registered AdMob test device.

## Deployment and remaining owner steps

Deployed on 7 December 2026 to `riddle-quest-ec2b2` with `firebase deploy --only functions:admobRewardedVerification,functions:claimAndroidRewardedContinue`: the verification endpoint `https://europe-west1-riddle-quest-ec2b2.cloudfunctions.net/admobRewardedVerification`, and the claim callable in us-central1 and europe-west1. No other function, rule or index changed. Live probes returned 400 for unsigned and forged queries and 405 for POST.

`ADMOB_REWARDED_AD_UNIT_IDS` is not yet set, so the endpoint records nothing and claims return `rejected`. To activate:

1. In AdMob, create a **Rewarded** ad unit for the Android app (reward: 1 × `continue`).
2. In that unit's advanced settings, set **Server-side verification** to the endpoint URL above and use the console's verify action.
3. Send the numeric unit ID (the part after `/`) to set `ADMOB_REWARDED_AD_UNIT_IDS` in `firebase-functions/.env.riddle-quest-ec2b2`, then redeploy only the two functions above.
4. Add `rewardedUnitId` to ignored `android/app/ads.properties`. In `ads-approval.json`, add the matching `rewardedUnitId` and `rewardedVerificationUrlConfigured: true`; production Gradle rejects a mismatch.
5. Verify on an authorized device with a registered test device: interstitial spacing, the rewarded button only when out of attempts, a granted continue, an early close granting nothing, and no interstitial within 90 seconds of a rewarded video.

The existing production prerequisites still apply: AdMob account approval, app/store linking, a published UMP message with a privacy URL, audience review and Data safety.

## Validation

- Android app suite: 33 suites / 299 tests passed, including the new timing, rewarded admission and claim-retry tests, plus TypeScript.
- Functions: `pnpm build` passed (layout, module-cycle, artifact and capacity audits). The new verification tests use a real P-256 key pair; binding and session tests pass. In the full functions unit suite, `index.test.ts` (missing `web-push` module) and one `profile.test.ts` assertion fail identically on the unchanged branch.
- Native: `assembleVerification` succeeded in test mode (70,319,893 bytes, SHA-256 `2f380af218004d34cd9b665cc4caba2d09b6ec1a6bc32e68b403445cc3930061`) and in disabled mode. The disabled DEX contains no rewarded SDK class; test mode does.
- No physical device or emulator was available, so no ad was displayed and no live verified grant was observed.
