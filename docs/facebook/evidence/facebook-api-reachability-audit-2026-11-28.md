# Facebook API inventory and reachability audit — 28 November 2026

Audited checkout: `facebook`, HEAD **`03e70215766b0f6b5fd05a3f5d632d9d7fab1e10`**. This section records a read-only primary-reference comparison, not runtime execution or full source-reachability acceptance. No SDK method was invoked, test run, application/configuration changed or new bundle uploaded.

## Primary-reference inventory recheck

**No omitted current public SDK entry point or returned-object method was found.** The [existing inventory](../facebook-api-research-2026-11-27.md) still accounts for **79 distinct entry points**: 78 method headings in the current root and seven module references, plus the already listed `player.getAssociatedAppsASIDAsync`. That method remains in the root changelog and downloaded SDK despite lacking its own heading in the Player page. The Zero Permissions overview contains no additional unmatched method heading.

| Reference family | Method headings |
| --- | ---: |
| Root/core, ads, matchmaking and current tournament | 34 |
| Player | 14 |
| Context | 6 |
| Payments | 5 |
| Tournament | 6 |
| Community | 4 |
| Room | 1 |
| Overlay factories/management | 8 |

The returned-object tables/headings also match the inventory: AdInstance 3, SignedPlayerInfo 2, SignedASID 2, SignedAssociatedAppASID 3, ConnectedPlayer 1, ContextPlayer 1, Tournament 6, LiveMatch 2 and OverlayView 9 operations. These **29 object-specific operations** are not 29 additional independent integrations. Constructors and SDK implementation helpers were excluded from the comparison. The 12 owner-excluded entry points and their removed consumers remain excluded; this audit does not revive them.

The four documented OverlayView operations **`getStatus`, `getInitialData`, `getErrors` and `updateAsync` remain current, not deprecated**. They were already included in the primary inventory, and the [current submission checklist](../facebook-api-submission-checklist-2026-11-27.md#returned-object-coverage-and-remaining-gaps) explicitly records them as undeclared/unused. Thus there is no new inventory delta, but their integration gap remains visible. Historical justification that fixed templates did not need them is not a provider-obsolescence finding. [OverlayView reference](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/overlayViews#overlayview)

## Removal and deprecation checks

- Raw player names/photos remain removed for Zero Permissions; generic enum-helper `getName` strings in the downloaded SDK are not `player.getName`. Global leaderboard operations remain deprecated in the Zero Permissions reference. [Current migration/API reference](https://developers.facebook.com/documentation/games/build/zero-permissions/api-reference)
- Statistics wrappers and `getRewardedInterstitialAsync` remain absent from the reviewed v8 method references and downloaded SDK. The root AdType table also marks rewarded interstitial unsupported. Banner methods remain documented during phase-out, with service ending **31 March 2027**, not already unavailable. [Root reference](https://developers.facebook.com/documentation/games/sdk-reference/v8.0), [banner guide](https://developers.facebook.com/documentation/games/monetize/in-app-ads/banner-ads)
- Instant Games subscriptions remain unsupported. `developerPayload` remains deprecated and no longer populated after **30 October 2026**; purchase correlation uses the purchase token. Rewarded-video purchase fallback remains a limited pilot, not a newly general replacement purchase API. [Current IAP guide](https://developers.facebook.com/documentation/games/monetize/in-app-purchases)
- No additional documented Favorites/bookmark method was found in the reviewed v8/Zero Permissions method inventories. This is a bounded public-reference finding, not proof about every private or future platform capability.

## Fresh reference evidence

All URLs below returned HTTP 200 on **28 November 2026, 16:15:06–16:16:37 UTC**. Documentation requests used `Accept: text/markdown` and returned Markdown; the SDK returned JavaScript and was inspected as text only. Private snapshots and retrieval metadata use `/tmp/rq-facebook-api-recheck-2026-11-28-*`; the manifest is `...-manifest.json` and the mechanical method-name comparison is `...-comparison.json`.

| Official source | SHA-256 |
| --- | --- |
| [Root v8](https://developers.facebook.com/documentation/games/sdk-reference/v8.0) | `11bb38ea997d44c632243fee332228b005068a022dfa886c45f57e619fc6ce22` |
| [Player](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/player) | `093e59f38e599123f629cfeb1ea765782a953f6ede57d0df47bfe515ad41c3b0` |
| [Context](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/context) | `9d4f7da14b858cc79968664c633e160c61e419ff19737bdf54e5a13db3757732` |
| [Payments](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/payments) | `f53b10b7095729552478f2b115a447e1df34ed996a10aef50d2ccc8f9eadf52a` |
| [Tournament](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/tournament) | `db26143d555685884e262f24670ac869f0c60f24adabc036b39c38b95e92bb40` |
| [Community](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/community) | `1b48608d15a7b485f475f8b640d503352f24ff3f032bf9da29b1e4b4fb175028` |
| [Room](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/room) | `f4b2c6f244926745eceabc2302fa069058eb8863973a479eef522558f0958226` |
| [Overlay views](https://developers.facebook.com/documentation/games/sdk-reference/v8.0/overlayViews) | `559c2150d1b14a0b99f5bb476d7c482d75e6cbb6e07cfb47cfe0300ebcdd7e14` |
| [Zero Permissions overview](https://developers.facebook.com/documentation/games/build/zero-permissions/api-reference) | `c3d90d2f3693f79eb65ffbbf1bd6e44ccde93105675d0ec5373df846f33845c5` |
| [Public v8 SDK](https://connect.facebook.net/en_US/fbinstant.8.0.js) | `13a84f7e5a1160c5309f4ce4774e2e3100b22eadae7b234f2966871248aefd66` |
| [IAP guide](https://developers.facebook.com/documentation/games/monetize/in-app-purchases) | `7e15606c8534a50922d3c4d7bec9a663e9f084a6e4514826bb4f39592f0591dc` |
| [Banner guide](https://developers.facebook.com/documentation/games/monetize/in-app-ads/banner-ads) | `eb2b0e39ec8359798610b885575b458784ecd4ec87e0c9744347be347d29fa14` |

The downloaded SDK is **621,820 bytes** and differs in hash from the 27 November inventory snapshot. That difference alone does not establish a public API change, breaking behavior or artifact mismatch. The observed documented API inventory remains unchanged; the current SDK text corroborates associated-app methods, overlay destruction and the listed removals. No live SDK loading or execution was used to inspect it.

Meta documentation discovery independently returned the same root, Player, OverlayView, Zero Permissions, banner and IAP reference families. Search snippets were used for discovery, not to override full current contracts. Native availability, app permissions, real-player behavior, the six already-known workflow prerequisites and final submission acceptance were outside this inventory recheck.

## Uploaded version 25 and source reachability

The immutable version 25 ZIP still hashes to `2ecc0bc8e99feb1a8f394aae56b55a83646baa1a1282a10aedd6805670524458` (2,856,055 bytes, 423 entries). Every method name in the 51 W and 10 C checklist rows occurs in its JavaScript. This is a token-presence check, not proof of execution. The private result is `/tmp/rq-facebook-v25-retained-artifact-audit-2026-11-28.json`, SHA-256 `c643daff6688810ca83e4855296f2cecada9c6fd865ee7f50f76c5720ff597bc`. The existing canonical artifact audit remains the broader target-boundary check.

Two independent source audits traced retained callers through the actual entry and shared UI. Identity/age, SDK saves and preferences, pause/Quit/deletion cleanup, rewarded continuation, interstitial cadence, banner layout and gated commerce remain composed. The social, overlay, leaderboard, shortcut, community and lifecycle audit found no additional missing adapter. These findings establish source reachability only; prerequisites and native acceptance remain separate.

The audit found two corrections:

1. **POST context coverage was overstated.** The SDK type includes POST, but client and preserved provider admission accept THREAD/GROUP only. Checklist row 51 and J06 now state that boundary. No POST participation workflow is claimed, and no protected provider change was made.
2. **Panel retirement did not reach native admission.** The multiplayer UI discarded late feedback, but its cancellation did not reach the chooser/matching adapter. A pending banner guard or matching eligibility check could therefore open native UI after the initiating panel retired. A bootstrap/coordinator regression reproduced both unwanted calls before implementation: 2 failed cases in 0.244 seconds, recorded in `/tmp/rq-facebook-social-panel-cancel-red-2026-11-28.log`. The subsequent [web correction and verification](facebook-web-social-admission-2026-11-29.md) include the analytics forwarding and direct-invitation findings; this finding does not establish native reproduction.

The optional OverlayView methods remain unused: current profile templates have fixed initial data and no dynamic update model. Calling them without a consumer would not create a completed player workflow; raw overlay errors also require a deliberate diagnostic boundary. The six missing SDK workflows, ten conditional entries and remaining host acceptance checks stay open in the authoritative checklist. The counts must not be presented as 79 completed integrations.
