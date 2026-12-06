# Advertising rollout eligibility — 6 December 2026

The owner requested native AirConsole advertising and Google advertising on destinations without a provider ad API. This audit covers all 53 current tracker targets. It chooses the next evidence-backed route; it does **not** claim a network is configured, ads are being served, a game is approved, or revenue has been earned.

## Google route and release boundary

- **Native Android:** use a target-owned Google Mobile Ads/AdMob integration. Google requires app registration and real app/ad-unit configuration; confirm the compatible native SDK and consent before initialization. The current Android app is native, so a web tag is not its native ad implementation. [Google Android setup](https://developers.google.com/admob/android/next-gen/quick-start).
- **Ordinary web browser:** use **AdSense H5 Games through the Ad Placement API**, not a generic AdMob JavaScript fallback. H5 Games is an application-based product requiring an approved AdSense account. [H5 signup](https://developers.google.com/ad-placement/docs/signup).
- **HTML5 inside a mobile app:** AdMob support requires the host app to register its WebView with Google Mobile Ads and supply the relevant ad units. An iframe inside Telegram, Discord, Zoom or another company's app does not establish that integration. [Google's documented web/app distinction](https://developers.google.com/ad-placement/docs/example).

A missing provider ad API is not advertising permission. Keep Google code out of provider-only and ad-free targets. For an eligible target, complete account/site/app approval, consent and privacy configuration, natural-break pause/audio/resume behavior and no-fill recovery using test mode before production activation. Valuable shared rewards retain server-authoritative, idempotent grants. This audit initiates no real ad requests or paid campaign.

## Observed account and runtime gates

At approximately 14:02–14:05 UTC on 6 December, reactivation of the existing inactive AdMob account was requested and the provider reported review pending. The AdSense account shows Open but lists only AdMob as an active product. H5 Games/site approval and consent/CMP configuration remain unverified; this is not evidence of ad serving. The official H5 signup form was opened, but its initial account-selection control could not be activated; no details were entered or form submitted. A subsequent AdMob access step encountered an ad-blocker prompt, and browser privacy/security settings were unchanged. [Sanitized account receipt](evidence/ads-account-readback-2026-12-06.json).

The standalone web H5 adapter remains disabled in its current configuration. The Android deployment branch still contains historical Expo source while canonical main uses bare React Native; reconcile that runtime before introducing a native AdMob adapter. No new SDK or ad-unit configuration is established by this audit.

## Classification

**Native/provider ads** means a documented provider route exists, even where invitations or commercial approval remain missing. **Google ads candidate** means the Google product fits the runtime, subject to the listed approvals. **Explicit no external ads** records an affirmative ad-free restriction. **Approval/policy unverified** means neither external-network permission nor a usable provider contract has been established for this release; leave ads disabled while resolving that evidence.

Current routing: 16 native/provider ads, 4 explicit no external ads, 29 approval/policy unverified, 4 google ads candidate.

| Target ID / destination | Classification | Route or outstanding gate | Basis |
| --- | --- | --- | --- |
| `jest` — Jest | Native/provider ads | Only Jest rewarded ads; invite-only beta. Confirm invitation and current SDK contract; preserve the present ad-free release. | [Source](https://docs.jest.com/requirements/gameplay) |
| `facebook` — Facebook | Native/provider ads | Use target-owned FBInstant placements and existing backend capability/age gates; no Google fallback. | [Source](https://developers.facebook.com/docs/games/instant-games/) |
| `youtube` — YouTube | Explicit no external ads | Playables prohibit in-game ads. Preserve the self-contained ad-free artifact. | [Source](https://developers.google.com/youtube/gaming/playables/certification/requirements_monetization) |
| `reddit` — Reddit | Approval/policy unverified | No approved external-ad contract established; existing same-origin Devvit boundary must remain intact. | [Source](https://developers.reddit.com/docs/devvit_rules) |
| `netflix` — Netflix | Explicit no external ads | Netflix describes mobile/TV games as ad-free; private partner contract remains unavailable. | [Source](https://help.netflix.com/en/node/132197) |
| `yahoo` — Yahoo | Approval/policy unverified | Partner contract unavailable. Keep the candidate self-contained until an approved ads contract exists. | [Source](https://www.yahoo.com/games/) |
| `gamesnacks` — Google GameSnacks | Native/provider ads | Use GameSnacks.ad.break; direct adsbygoogle or Ad Placement API injection is forbidden. | [Source](https://developers.google.com/gamesnacks/developer/sdk/ad/break) |
| `itch` — itch.io | Google ads candidate | Current guidelines conditionally permit unobtrusive ads. Evaluate H5 eligibility for the exact itch iframe; Google approval is unverified and ads must not gate play. | [Source](https://itch.io/docs/creators/quality-guidelines#avoid-obtrusive-advertisements-or-third-party-logins) |
| `crazygames` — CrazyGames | Native/provider ads | Only CrazyGames SDK ads; disabled during Basic Launch. Full Launch eligibility remains separate. | [Source](https://docs.crazygames.com/requirements/ads/) |
| `newgrounds` — Newgrounds | Approval/policy unverified | The integrated Passport/medal/score API does not establish an approved external advertising route. | [Source](https://www.newgrounds.io/help/components/) |
| `gamejolt` — Game Jolt | Approval/policy unverified | Game API integration is not external-ad permission; verify developer terms and the actual hosted context first. | [Source](https://ssr.gamejolt.net/help-docs/game-api) |
| `coolmath` — Coolmath Games | Approval/policy unverified | Partner admission, advertising contract and supported runtime remain unverified. | [Source](https://developers.coolmathgames.com/) |
| `armor` — Armor Games | Approval/policy unverified | Obtain the accepted partner monetization/SDK contract; no external-network permission inferred. | [Source](https://developers.armorgames.com/docs/introduction/overview/) |
| `gamepix` — GamePix | Native/provider ads | Use GamePix SDK monetization; existing submission guidance excludes external advertising. | [Source](https://partners.gamepix.com/guidelines/submission) |
| `addictinggames` — Addicting Games | Approval/policy unverified | Existing editorial review does not approve a new ad network or advertising build. | [Source](https://www.addictinggames.com/about/upload) |
| `htmlgames` — HTMLGames.com | Approval/policy unverified | Zygomatic contract and supported advertising route remain unverified; distinct from Famobi. | [Source](https://www.htmlgames.com/contact/) |
| `playkovo` — PlayKovo | Approval/policy unverified | Public SDK candidate has no ad consumer; the approved release does not establish permission for Google ads. | [Source](https://github.com/Roobs-World/riddle-quest-admin/blob/deploy/playkovo/platforms/web/playkovo/release.json) |
| `kongregate` — Kongregate | Approval/policy unverified | Current candidate is ad-free; verify current accepted monetization contract before adding any network. | [Source](https://www.kongregate.com/en/developer/apply) |
| `lagged` — Lagged | Native/provider ads | Existing official intake evidence identifies a gated ads SDK; obtain provider access/terms before integration. | [Source](https://lagged.dev/) |
| `gamedistribution` — GameDistribution | Native/provider ads | Use the GD SDK with assigned game ID, lifecycle and actual provider activation. | [Source](https://github.com/GameDistribution/GD-HTML5) |
| `gamemonetize` — GameMonetize | Native/provider ads | Use the official SDK and verify/activate in its portal; no replacement Google tag. | [Source](https://gamemonetize.com/sdk) |
| `yandex` — Yandex Games | Native/provider ads | Use Yandex SDK advertising after console monetization approval; current source authority remains unbound. | [Source](https://yandex.com/dev/games/doc/en/sdk/sdk-adv) |
| `telegram` — Telegram | Approval/policy unverified | Mini App/WebView hosting does not prove an app-owner Google SDK bridge or ad permission. | [Source](https://core.telegram.org/bots/webapps) |
| `y8` — Y8 | Native/provider ads | Y8-managed advertising needs approved studio/game access; unauthorized ads are not permitted. | [Source](https://developer.y8.com/) |
| `playgama` — Playgama | Native/provider ads | Only Playgama Bridge ads; sandbox availability and catalog qualification remain separate. | [Source](https://wiki.playgama.com/playgama/game-requirements/advertising-requirements) |
| `amazon` — Amazon Appstore Web App | Approval/policy unverified | Store/runtime eligibility and advertising policy must be established for this web-app target. | [Source](https://developer.amazon.com/apps-and-games) |
| `jiogames` — JioGames HTML5 | Native/provider ads | Prior official research identifies partner advertising/SDK access; contract and native validation remain gated. | [Source](https://developer.jiogames.com/) |
| `famobi` — Famobi | Approval/policy unverified | Existing submission eligibility and private partner SDK/ads agreement remain gated. | [Source](https://famobi.com/developers/?locale=en) |
| `gamepush` — GamePush Distribution | Native/provider ads | The documented gp.ads route exists; URL-only distribution review is not integrated SDK/monetization approval. | [Source](https://docs.gamepush.com/tutorials/game-with-own-backend/) |
| `softgames` — SOFTGAMES | Approval/policy unverified | Publishing enquiry does not approve ad technology, placements or a distribution contract. | [Source](https://www.softgames.com/html5-game-publishing/) |
| `wgplayground` — WGPlayground | Approval/policy unverified | Registration agreement and provider advertising contract remain unresolved. | [Source](https://www.wgplayground.com/developers) |
| `miniplay` — Miniplay | Approval/policy unverified | Partner SDK/access and accepted advertising terms remain unverified. | [Source](https://ssl.miniplay.com/dev/docs/overview) |
| `kizi` — Kizi | Approval/policy unverified | Partner monetization and runtime contracts remain unverified. | [Source](https://kizi.com/developers) |
| `huawei` — Huawei Quick Game | Approval/policy unverified | Quick Game runtime, regional account and supported advertising contract require target-specific review. | [Source](https://developer.huawei.com/consumer/en/quickGame/) |
| `gameflare` — GameFlare Distribution | Approval/policy unverified | Distribution/API review must establish the supported advertising and consent contract. | [Source](https://distribution.gameflare.com/developers/) |
| `shockwave` — Shockwave | Approval/policy unverified | Partner admission and advertising contract remain unverified. | [Source](https://developers.shockwave.com/) |
| `airconsole` — AirConsole | Native/provider ads | Owner authorized native breaks. showAd requests AirConsole Hero/multiscreen promotion, not AdMob. Native source and replacement seal passed local checks; actual provider delivery remains unverified. | [Source](https://developers.airconsole.com/airconsole-hero-and-revenue) |
| `world` — World App Mini Apps | Approval/policy unverified | Mini App terms/content approval and supported advertising model remain unverified. | [Source](https://docs.world.org/mini-apps/quick-start/installing) |
| `farcaster` — Farcaster Mini Apps | Approval/policy unverified | Mini App SDK availability is not a verified advertising contract or Google approval. | [Source](https://miniapps.farcaster.xyz/docs/getting-started) |
| `pi` — Pi Apps Platform | Native/provider ads | Pi.Ads provides interstitial/rewarded routes; network eligibility and server reward-status verification are required. | [Source](https://developers.minepi.com/docs/api-reference/SdkReference) |
| `minipay` — MiniPay Mini Apps | Approval/policy unverified | Listing intake does not establish wallet-app advertising permission or a Google WebView bridge. | [Source](https://docs.minipay.xyz/) |
| `zoom` — Zoom App Marketplace | Approval/policy unverified | Current candidate is ad-free; Zoom Marketplace/native-client advertising permission is unverified. | [Source](https://github.com/Roobs-World/riddle-quest-admin/blob/2314bbc0e4c3fb13b0d6b7e77d42af6a556ddcb7/docs/zoom/zoom-release.md) |
| `miro` — Miro Marketplace | Approval/policy unverified | Marketplace terms and embedded advertising permission remain unverified. | [Source](https://developers.miro.com/docs/publish-your-app) |
| `greenhouse` — Greenhouse Games | Approval/policy unverified | Developer access/terms and supported advertising route remain unverified. | [Source](https://docs.ghg.gg/getting-started) |
| `ozogames` — OzoGames | Approval/policy unverified | Flexible advertising is advertised, but SDK, consent and commercial terms remain unspecified. | [Source](https://ozogames.com/for-developers/) |
| `slowden` — SlowDen | Approval/policy unverified | Hosted-URL discovery intake has no verified external-ad contract; preserve the accepted ad-free submission while checking terms. | [Source](https://slowden.com/submit/) |
| `noadsgames` — NoAdsGames | Explicit no external ads | Publishing rules prohibit every advertising format and ad-network scripts, including after approval. | [Source](https://noadsgames.org/en/publish-game) |
| `yalgames` — YalGames | Google ads candidate | Terms acknowledge developer-managed ads; submit a specific H5 proposal. Advertising arrangements need disclosure, written agreement and Google approval before activation. | [Terms §8](https://yalgames.com/terms-of-use/), [submission terms](https://yalgames.com/developers/) |
| `rando` — Rando.gg | Explicit no external ads | Its policy says it screens/removes games serving ads; preserve the separate ad-free URL. | [Source](https://rando.gg/privacy/) |
| `android` — Android / Google Play | Google ads candidate | Reconcile the historical Expo deployment branch with canonical bare React Native first; then native AdMob, actual app/ad-unit IDs, consent and review approval. | [Source](https://developers.google.com/admob/android/next-gen/quick-start) |
| `poki` — Poki | Native/provider ads | Use Poki commercialBreak/rewardedBreak; monetization is served entirely by its SDK and agreement. | [Source](https://developers.poki.com/guide/how-monetization-works) |
| `discord` — Discord Activities | Approval/policy unverified | Native purchases do not establish third-party ad permission; confirm Activity policy, proxy and mobile-host constraints. | [Source](https://docs.discord.com/developers/monetization/overview) |
| `web` — Standalone website / Google H5 Ads | Google ads candidate | Use AdSense H5 Games/Ad Placement API; the existing adapter is disabled. Account reactivation is pending and H5/site approval and consent configuration are unverified. | [Source](https://developers.google.com/ad-placement/docs/signup) |

## Evidence limits and implementation order

The selected primary sources for Google, Jest, YouTube, Netflix, GameSnacks, CrazyGames, Poki, Yandex, Playgama, Y8, Pi, AirConsole, GameDistribution, GameMonetize, NoAdsGames and Rando were rechecked on 6 December. An independent primary-source review also checked itch.io, SlowDen and YalGames. SlowDen’s [terms](https://slowden.com/terms/) anticipate third-party ads but do not establish permission for a newly added Google stack. Existing target release definitions and the [publishing research](../releases/research/html5-publishing-platforms-2026-09-20.md) supply the remaining route/history context. An unverified row is deliberately not a claim that the provider has no ad API or permits Google. The table is an eligibility audit, not a 53-platform SDK certification.

Jest's current gameplay guide permits only invite-only native rewarded ads; its older [launch checklist](https://docs.jest.com/launch-checklist) still says no in-app ads. Obtain an explicit invitation/current contract before changing the existing ad-free Jest build. AirConsole's native breaks currently promote Hero; SDK invocation must not be reported as AdMob impressions or advertising earnings.

The approved [AirConsole unit](../../airconsole/native-break-candidate-2026-12-06.md) is implemented and sealed with its local-test limits recorded separately; real provider/native acceptance remains outstanding. Resolve the actual Google account/app/site configuration for standalone web and native Android next. Review hosted-directory candidates against their exact embedded domain and accepted terms before adding any external network. Preserve the ad-free artifacts used by NoAdsGames, Rando, Netflix and YouTube, even if they share game code with an advertising-capable web target.
