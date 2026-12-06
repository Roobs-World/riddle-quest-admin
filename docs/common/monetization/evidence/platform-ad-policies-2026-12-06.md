# Platform advertising policy follow-up — 6 December 2026

Primary-source readback completed at approximately 14:36 UTC. Scope: PlayKovo, Game Jolt, Newgrounds, Kongregate, OzoGames, SlowDen, Discord and Zoom. This supplements the [53-target routing audit](../ads-rollout-2026-12-06.md). It records published policies and documented API routes, not accepted commercial agreements, live SDK operation, Google approval, ad serving or earnings. No account changes, submissions, contacts, browser automation or ad requests were made for this research.

The review establishes PlayKovo and Kongregate as **native/provider ads**, Zoom as **explicit no external ads**, and OzoGames as a **conditional Google ads candidate**. Subsequent Miro and Coolmath checks below also establish explicit exclusions. The final 53-target totals are **18 provider routes, five Google candidates, seven explicit exclusions and 23 unverified routes**. A candidate still needs destination approval for its specific integration and Google approval for its actual hosting context.

## PlayKovo — provider route established

The official [26 October SDK placement guide](https://developer.playkovo.com/developers/blog/where-to-place-ads-html5-game-without-losing-players) documents `window.PlayKovoSDK.showInterstitial` and `showRewarded`, natural breaks, cooldowns and no-fill/error recovery. The [7 November SDK/bridge guide](https://developer.playkovo.com/developers/blog/playkovo-mobile-bridge-result-statuses-rewarded-cancelled-cooldown) says SDK 2 routes ads, cloud saves and lifecycle/audio itself; new integrations use `playkovo-sdk.js` rather than adding the older mobile bridge.

Current [submission rules](https://developer.playkovo.com/submission-rules) state that provider advertising and revenue sharing operate now. Only PlayKovo-delivered ads qualify for its revenue-share program. Developer-supplied monetization must meet its advertising rules: general-audience content, no covered gameplay or automatic tabs, and no undeclared data services. Replacing a build can trigger review. These rules acknowledge external monetization; they do not require or justify a Google fallback when a provider ad API exists.

**Next:** implement and verify the target-owned SDK 2 interstitial consumer against the exact supported contract, then submit an updated build. Existing live release evidence remains ad-free inside the game. Do not infer partner/mobile approval or measured earnings from SDK availability. The older October article's payout wording is superseded by the current rules; no revenue forecast is derived here. The JavaScript contract URL in the local release definition was unavailable to the web reader, so official guides establish the route but do not replace exact API validation.

## Kongregate — provider route; external ads prohibited without an exception

The official [submission instructions, updated 11 May 2026](https://blog.kongregate.com/hc/en-us/articles/44395849259661-SUBMISSION-How-do-I-submit-a-game-to-Kongregate-It-s-Easy), state: “Your game cannot include any third-party advertising or sponsorships”. They also require approved developer registration and the upload agreement; exceptions require Kongregate's decision. The [April 2026 revenue guide](https://blog.kongregate.com/hc/en-us/articles/44203568691341-REVENUE-How-do-developers-earn-revenue-from-their-games) identifies provider advertising programs.

The official [Advertising API page](https://www.kongregate.com/en/pages/kongregate-apis%7Ckongregate-advertising-api) documents JavaScript `kongregate.mtx.initializeIncentivizedAds()` / `showIncentivizedAd()` and availability/opened/completed/abandoned events. Its indexed content was readable; direct opening failed. It describes incentivized ads, so it is not authority to invent a non-rewarded implementation or client-side valuable rewards.

**Next:** preserve the ad-free candidate until developer admission and the current supported program/API are confirmed. Use Kongregate's route, with authoritative reward handling if later approved. Do not add Google tags.

## OzoGames — conditional Google H5 proposal candidate

The [official developer page](https://ozogames.com/for-developers/) expressly says it currently provides no advertising SDK and does not manage in-game monetization. Developers may operate their own approved monetization and retain that in-game revenue, separately from surrounding page ads. It also states: “Third-party monetization systems are not automatically approved or guaranteed to be compatible.”

**Next:** obtain approval for the specific H5 integration and exact iframe/hosting domain, including disclosure, consent and non-disruptive placements. Existing editorial submission is not that approval. This is stronger evidence than merely having no mandatory SDK, but it does not establish Google account/site eligibility or compatibility.

## Zoom — advertising excluded by app review guidance

The current [app review process, Usability section](https://developers.zoom.us/docs/distribute/app-review-process/), says: “Your app should not present advertising to Zoom users or collect user information for marketing purposes.” The [API terms](https://www.zoom.com/en/trust/legal/zoom-api-license-and-tou/) also make Marketplace publication subject to its developer agreement.

**Next:** retain the ad-free Zoom candidate. The explicit review criterion is sufficient to exclude a Google advertising rollout here; the existence or absence of another Zoom ad product does not alter it. This review did not establish an Activity-style publisher ad API or an exception for Riddle Quest.

## Game Jolt — external advertising approval remains unverified

The [official Terms of Use repository](https://github.com/gamejolt/terms/blob/main/terms/global.md), section 4, bars commercial advertising in user content except where Game Jolt explicitly permits it. The posted document is dated 24 February 2022; the public terms page had no readable body in this research tool. The [official Marketplace distribution agreement](https://github.com/gamejolt/terms/blob/main/distribution-agreement/global.md), sections 1, 4.3 and 6, describes Game Jolt placing Google AdSense or other network ads on product pages and sharing that revenue. That is surrounding-page advertising, not authorization to inject a developer's Google network into the playable build.

**Next:** establish a specific exception/accepted agreement for developer-provided in-game ads before changing the artifact. The game API's identity, trophies, scores and storage are not an ad contract. No usable in-game publisher ad API was established in the sources checked; this is not a claim that none exists.

## Newgrounds — third-party disclosure rules, no established Google approval

Current [game guidelines](https://www.newgrounds.com/wiki/help-information/terms-of-use/game-guidelines) prohibit automatic redirects/popups and ad-serving shovelware. Third-party APIs or tracking require notice at startup and an opt-out that prevents third-party access to that session. The [Newgrounds.io component reference](https://www.newgrounds.io/help/components/) does not document an advertising component. Historical Flash advertising documentation is not evidence of a supported modern HTML5 ad route.

**Next:** verify acceptance of the particular external advertising service and an opt-out architecture that makes no third-party session requests after refusal. Keep Google disabled; neither the guidelines nor the current game API establishes approval of H5 ads in this hosted context. Do not classify all Newgrounds ads as prohibited solely from the shovelware rule.

## SlowDen — developer-hosted ads anticipated; specific approval unresolved

The [terms, updated 22 November 2026](https://slowden.com/terms/), sections 2, 5 and 10, distinguish developer-hosted submissions from Playgama partner games and SlowDen's surrounding-page AdSense. They prohibit deceptive advertising, take no share of developer earnings and state that third-party game hosts' terms/privacy practices apply. They expressly anticipate advertising in external games, but do not approve a particular developer Google stack. The submission's lack of mandatory SDK is not proof that every external network is accepted.

**Next:** confirm the actual listed URL/iframe and any approval needed for changing its disclosed monetization; preserve the existing ad-free intake meanwhile. No SlowDen publisher ad API was established. Playgama's ads inside Playgama-supplied games remain Playgama's route and do not authorize injecting Google into them. No denied endpoint was bypassed.

## Discord Activities — ads recognized, implementation/approval still unresolved

The [Ads Policy, updated 9 September 2026](https://support.discord.com/hc/en-us/articles/25516720403223-Ads-Policy), explicitly applies to native and third-party ads in Activities. Thus a blanket claim that Activities cannot contain ads would be unsupported. The [Developer Policy](https://support-dev.discord.com/hc/en-us/articles/8563934450327-Discord-Developer-Policy), rule 17, prohibits disclosing API Data to advertising networks or monetization services; rule 6 also restricts advertising/marketing messaging to users. These obligations cannot be satisfied by simply adding a generic ad tag.

The current [monetization overview](https://docs.discord.com/developers/monetization/overview) documents subscriptions and purchases. The [official documentation index](https://docs.discord.com/llms.txt) identifies the Embedded App SDK reference, but that reference could not be read through the web tool. No usable publisher placement API was established in the sources checked. Discord's advertiser-facing Quests product is not evidence of such an Activity SDK.

**Next:** establish the accepted Activity ad route, proxy/domain support, data isolation and mobile host capabilities for this app. A Discord mobile WebView does not prove that Discord has registered it for a third-party developer's AdMob integration. Keep the current build ad-free pending this evidence; retain the unverified category rather than asserting either universal prohibition or Google permission.

## Release evidence boundary

These recommendations change routing evidence only. The existing release tracker retains every target's account, artifact, submission, publication and metric state. Source links contain no account credentials or private identifiers. The standalone web H5 and native Android implementation work are separate units; this note does not certify either build or authorize production ad traffic.

## Subsequent Miro check — explicit exclusion

The release coordinator independently read the current [Miro app development policy](https://developers.miro.com/docs/app-development-policy) on 6 December. Its Business section prohibits “Advertising, including display ads, within the application experience.” It also prohibits using Miro data to target advertising. Preserve an ad-free Miro candidate. This is a destination advertising exclusion, independent of whether an SDK exists.

## Subsequent Coolmath check — explicit exclusion

The release coordinator read the current [Coolmath developer licensing checklist](https://developers.coolmathgames.com/) on 6 December. It explicitly instructs developers to “Remove any in-game ads” and add its simple SDK. Preserve an ad-free candidate; the SDK instruction alone is not a documented in-game advertising consumer. This final additional exclusion brings the current 53-target audit to **18 provider routes, five Google candidates, seven explicit exclusions and 23 unverified routes**.
