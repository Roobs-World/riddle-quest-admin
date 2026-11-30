# CrazyGames SDK v3 coverage

Reviewed against the current official documentation on 30 November 2026. This
inventory covers the expanded source on `deploy/crazygames`: guest Classic/Daily
play and the signed-in authoritative game, races, shop integration and opt-in
presence. Source support does not establish provider activation, successful
hosted acceptance, public availability or live monetization.

Guests retain 180 classic riddles and all 16 bundled languages. Signed-in play
uses the existing backend content, game rules and economy through a dedicated
CrazyGames identity. No guest coins or locally asserted outcomes become trusted
backend balances. See [online authority and configuration](online-integration.md).

## Initialization and saved game

| API surface | Actual consumer or boundary |
| --- | --- |
| `SDK.init()`, `SDK.environment` | Await the official v3 loader; accept `local` and `crazygames`. Native paid commerce additionally requires `crazygames`. |
| `data.getItem`, `data.setItem` | Guest game authority loads before writing. Signed-in preferences and recovery projections use keys scoped to verified UID and account generation; the server remains gameplay/economy authority. |
| `data.removeItem` | Account deletion removes only the current hosted preference and projection keys. The deletion epoch remains to reject stale work. |
| `data.clear` | Not needed: deleting every key could erase unrelated retained game state. |

Enable the Data Module in portal Progress Save settings. SDK synchronous write
acceptance is not proof of completed cloud synchronization. There is no alternate
localStorage authority when provider saves fail. Browser caches used by shared
online presentation are not imported as trusted profiles or balances. See the
[initialization](https://docs.crazygames.com/sdk/intro/) and
[Data Module](https://docs.crazygames.com/sdk/data/) contracts.

## Lifecycle, settings and app behavior

| API surface | Actual consumer or boundary |
| --- | --- |
| `game.loadingStart`, `loadingStop` | Real SDK/content/save or authenticated game startup, including interrupted boot cleanup. |
| `game.gameplayStart`, `gameplayStop` | Actual playable round/live-race activity and menu/result/modal/native-dialog boundaries. Delayed authoritative profile reads cannot stop a later round. Visibility pauses locally without duplicating provider focus events. |
| `game.settings.muteAudio`, settings listeners | Actual shared game audio honors host mute, visibility, native dialogs and `adStarted`; player sound preference is preserved. Retirement mutes immediately. |
| `game.settings.disableChat` | The game has no free-text player chat. Native friends, invitations and consent-based online status do not introduce chat. |
| `game.happytime` | A committed win that unlocks an achievement. |
| `game.reportGameCompletedPercentage` | Guest classic advancement divided by its actual bundled content count. Online backend content does not reuse the guest 180-riddle denominator. |
| `game.setGameContext`, `clearGameContext` | Non-sensitive mode/locale and guest classic level for support feedback; cleared at retirement. |
| `game.isOfflineMode` | Online identity, friends, leaderboard and banner work is unavailable. Midgame ads are suppressed; guest rewarded requests still require SDK completion. Signed-in play does not silently fall back to a second local economy. |
| `user.systemInfo.locale`, `applicationType` | Bundled locale choice; banners are disabled in native app containers. |
| SDK `--safe-area-inset-*` CSS variables | Padding for essential controls, with browser safe-area fallback. |

See the [game APIs](https://docs.crazygames.com/sdk/game/) and
[CrazyGames App rules](https://docs.crazygames.com/resources/crazygames-app/).

## Native ads and real rewards

| API surface | Actual consumer |
| --- | --- |
| `ad.requestAd('midgame', callbacks)` | A committed result queues an opportunity. Guest Continue or authoritative single-player victory Next consumes it before advancing. No forced mid-race request. Verified ad-removal entitlement suppresses these requests. |
| `ad.requestAd('rewarded', callbacks)` | Guest free hint, or the signed-in server-gated one-extra-attempt continuation after an exhausted supported game session. |
| `ad.hasAdblock()` | Unavailable opportunities are hidden and the condition is explained; detection failure never blocks core play. |
| `banner.requestResponsiveBanner(id)` | A single menu placement, requested only when fully visible and large enough. At least 20 seconds between requests; no periodic refresh loop. |
| `banner.clearBanner(id)` | Menu exit, visibility/ad/login interruption and retirement clear the owned placement. |
| `banner.requestBanner`, `clearAllBanners` | Alternative APIs unnecessary for the one responsive placement. |

Only `adFinished` can authorize the guest's reserved free hint; the same active
round must then commit its exact save receipt. Errors, duplicate callbacks and
account retirement cannot create duplicate grants. Online continuation separately
requires the authoritative exhausted session and idempotent server request. The
SDK callback is not signed impression proof. Neither path awards ad-based coins
or paid entitlements. See [video ads](https://docs.crazygames.com/sdk/video-ads/)
and [banners](https://docs.crazygames.com/sdk/banners/).

Basic Launch does not monetize. Provider fill, launch eligibility and the real
server rewarded-continuation switch remain external conditions, not build results.

## Identity, friends and account scope

| API surface | Actual consumer or boundary |
| --- | --- |
| `user.isUserAccountAvailable`, `getUser`, `showAuthPrompt` | Native display name/avatar and optional sign-in. Guest solo play remains available without authentication. |
| `user.addAuthListener`, `removeAuthListener` | Synchronous retirement of old save/game/auth/ad/commerce/room ownership before constructing a new session. Provider Data Module login also reloads the game. |
| `user.getUserToken({signingKeyType:'IN_GAME_AUTH'})` | The backend verifies official JWKS signature, expiry and the configured game ID. It issues generation-bound Firebase custom credentials and renewable App Check credentials. Display IDs cannot authenticate. |
| `user.listFriends({page,size})` | Signed-in menu panel with ten friends per page, cooldown-safe pagination and loading/error/empty states. Friend records alone do not assert game presence or authorize a room. |
| `user.showAccountLinkPrompt()` | Not used: automatic or cross-platform account linking is not implemented or advertised. |

A refresh cannot silently change UID/generation. Deletion rejects stale cached
provider assertions, including assertions that predate the deletion's accepted
clock tolerance. The SDK has no documented force-token-refresh API; that case
shows unavailable until a fresh assertion is supplied. Separate opt-in ambient
presence uses the game's verified backend, persisted consent and lifecycle
cleanup; it is not a fabricated native friends status. See the
[user module](https://docs.crazygames.com/sdk/user/).

## Multiplayer and invitations

| API surface | Actual consumer or boundary |
| --- | --- |
| `game.updateRoom`, `leftRoom` | Report actual authoritative live-race state. Private waiting challenges are joinable; matched rooms use a server-issued shared opaque ID and are not publicly joinable. Terminal/leave/retirement clears the native room. Viewer-specific tickets are never public room IDs. |
| `game.inviteParams`, `addJoinRoomListener`, `removeJoinRoomListener` | Validate incoming challenge hints with the backend before routing to the normal acceptance/resume UI. Available, accepted and creator-owned challenges support the appropriate join/resume path. |
| `game.inviteLink` | Generates a genuine CrazyGames link only for the current validated private waiting lobby. The UI presents/copies that link; creating it is not proof of delivery or acceptance. |
| `game.getInviteParam` | Unnecessary alternative to reading the validated `inviteParams` object. |
| `game.isInstantMultiplayer` | Routes into the real race lobby. Automatic room creation on startup is not implemented; do not enable or claim strict instant-multiplayer placement yet. |
| `showInviteButton`, `hideInviteButton`, old `isInstantJoin` | Deprecated/superseded APIs are not used. |

Public/private matchmaking, results, history, rematches, invitations and safety
permissions are supplied by the existing server authority. The SDK reports and
routes those rooms; it does not create an independent multiplayer backend. See
the official [multiplayer contract](https://docs.crazygames.com/sdk/game/).

## Shop, fulfillment and provider activation

| API surface | Actual consumer or boundary |
| --- | --- |
| `store.isAvailable` | Native platform/device availability, verified signed-in identity and server activation must all permit checkout. |
| `store.getCatalogItems` | Paginated current personalized catalog intersected with approved server SKU mappings; no guessed prices or products. |
| `store.getPlayerInventory` | Paginated inventory used during recovery and cleanup of already verified fulfillment. |
| `store.buyItem` | Native checkout after reserving one outstanding purchase for the current account generation. The callback alone grants no value. |
| `store.consumeItem` | At-most-once cleanup after a signed order has already granted its entitlement; uncertain consumption is not blindly repeated. |
| `store.setSandbox` | Applies only the validated server environment; production economy cannot receive sandbox grants. |
| `user.getXsollaUserToken`, `analytics.trackOrder('xsolla', order)` | Alternative direct-Xsolla integration is not used alongside native Store checkout. No client-invented order or duplicate payment reporting is submitted. |

The documented [native Store beta](https://docs.crazygames.com/sdk/store/) and
[in-game purchase program](https://docs.crazygames.com/sdk/in-game-purchases/)
require invitation and real project provisioning. Signed Xsolla fulfillment,
idempotent grants/refunds, deletion/replay protection and uncertain-purchase
recovery are described in the [commerce runbook](commerce.md). Activation and
hosted payment acceptance remain required; a successful bundle does not prove a
working payment account.

## Leaderboards

`user.submitScore({score, encryptedScore})` consumes committed total wins from
local or authoritative play. It never submits as a guest or offline, coalesces
absolute scores, observes cooldown, encrypts with AES-GCM and a fresh 12-byte IV,
and rechecks session ownership after encryption. The configured client method
has no board-ID argument.

The checked-in configuration is disabled and supplies no fabricated key or game
ID. Disabled submission code is absent from the bundle. Provider invitation,
actual portal settings and the [leaderboard configuration guard](leaderboard-integration.md)
are required before enabling it. The client encryption key is obfuscation, not
server authority; a resolved call does not establish rank acceptance. See
[availability](https://docs.crazygames.com/sdk/leaderboards/) and the
[client contract](https://docs.crazygames.com/sdk/leaderboards-client/).

The separate [server leaderboard API](https://docs.crazygames.com/sdk/leaderboards-api/)
requires a private game API key and verified native user identity. No private key
is bundled or invented. It is an alternative future authoritative submission
path, not a second simultaneous score writer.

## Unsupported or unconfirmed surfaces

Exposed script names such as `dailyEvent`, `getLaunchContext`, `getDailyState`,
`completeDailyPuzzle`, `addDailyFreeze` and `repairDailyStreak` did not have a
public documented integration contract in this audit. The game keeps its actual
daily mode; it does not call undocumented methods or claim native Daily Events
acceptance. Cross-platform account merging, free-text chat, native push and
strict instant-entry multiplayer are not advertised.

## Authentication ID validation

All configured game IDs use the [same bounded opaque-string policy](game-id-contract.md).
The official User API defines a string; its numeric example does not establish a
numeric-only requirement. JWT claim equality remains exact, and no draft UUID or
iframe slug is substituted for the still-unverified assigned ID.

## Remaining acceptance

Release packaging must reject missing real online configuration. The current
portal game ID and optional provider invitations are not invented to pass that
guard. Ordinary browser play and the actual hosted SDK preview must verify the
new artifact's authentication, account changes/deletion, two-player rooms,
invitation resume, save recovery, native mute, ads, banner cleanup, friends,
presence opt-in and Store recovery/fulfillment. Previous local evidence belongs
to the older solo candidate. No hosted/public claim follows from source review,
TypeScript compilation or the engineering artifact audit.
