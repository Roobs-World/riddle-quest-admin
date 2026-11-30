# CrazyGames SDK v3 coverage

Audited against the current official HTML5 documentation on 30 November 2026.
This records the classic/daily SDK expansion checkpoint. The owner subsequently
requested online multiplayer and shop parity; that additional work is not represented
by this checkpoint and remains required before a final release.

This is coverage of the classic/daily CrazyGames build, not a statement that every
CrazyGames service is enabled or that the game has passed hosted review.
The local game retains 180 classic riddles and all 16 bundled languages.

## Initialization and saved game

| API surface | Consumer or explicit boundary |
| --- | --- |
| `SDK.init()`, `SDK.environment` | Await the official v3 loader before starting; accept only `local` and `crazygames`. |
| `data.getItem`, `data.setItem` | Load the one game key before writing. The SDK selects guest/account storage. Save failure blocks further mutations and supports retry. |
| `data.removeItem`, `data.clear` | Not called: reset replaces the owned save key through the existing save transaction. Broad deletion adds no necessary behavior. |

The Data Module must be enabled in portal Progress Save settings. Its synchronous
write acceptance is not proof that remote synchronization has completed. The game
has no alternate browser-storage fallback. See the official
[initialization](https://docs.crazygames.com/sdk/intro/) and
[Data Module](https://docs.crazygames.com/sdk/data/) contracts.

## Lifecycle, settings and app behavior

| API surface | Consumer or explicit boundary |
| --- | --- |
| `game.loadingStart`, `loadingStop` | Actual save/content boot, including interrupted boot cleanup. |
| `game.gameplayStart`, `gameplayStop` | Playable round/menu/result boundaries and native ad/login interruptions; deduplicated. Visibility pauses locally without duplicating provider focus events. |
| `game.settings.muteAudio`, settings listeners | Host mute always wins. Video audio mutes at `adStarted`, restores at terminal callback subject to current host/visibility state. |
| `game.settings.disableChat` | No chat exists in this solo target. Required before adding multiplayer chat. |
| `game.happytime` | A committed win that unlocks an achievement. |
| `game.reportGameCompletedPercentage` | Saved classic advancement divided by the actual content count, including initial load. |
| `game.setGameContext`, `clearGameContext` | Non-sensitive mode, level and locale for support feedback. |
| `game.isOfflineMode` | Hides online friends/login/score/banner features and suppresses midgame ads. Rewarded requests still require the SDK's completion callback. |
| `user.systemInfo.locale`, `applicationType` | Bundled language selection and disabling banners in native app containers. |
| SDK `--safe-area-inset-*` CSS variables | Platform-specific padding for important interface controls, with browser `env()` fallback. |

These are the official [game APIs](https://docs.crazygames.com/sdk/game/) and
[CrazyGames App rules](https://docs.crazygames.com/resources/crazygames-app/).

## Native ads and the reward consumer

| API surface | Actual consumer |
| --- | --- |
| `ad.requestAd('midgame', callbacks)` | A saved win/loss marks an opportunity. The actual request occurs when the player leaves the result using Continue. Skips do not queue an ad. |
| `ad.requestAd('rewarded', callbacks)` | Optional “Watch an ad for a hint” action in an eligible active round. |
| `ad.hasAdblock()` | Hides unavailable ad opportunities and explains the condition. Core gameplay remains available. Detection failure does not block the game. |
| `banner.requestResponsiveBanner(id)` | One reserved menu placement, requested only when fully visible and appropriately sized. At least 20 seconds between requests, no periodic refresh loop. |
| `banner.clearBanner(id)` | Clears on menu exit, visibility/ad/login interruptions, and session retirement. |
| `banner.requestBanner`, `clearAllBanners` | Alternatives unnecessary for the single responsive placement; its owned ID is cleared explicitly. |

The shared authority reserves the hint and blocks concurrent mutations before
requesting a rewarded ad. Only `adFinished` can authorize one free hint in that
same active round/session; the hint goes through the normal exact save receipt.
An ad error, thrown request or retired account resolves without a grant. Duplicate
callbacks cannot grant twice. Coins and paid entitlements are never granted by
these callbacks. SDK ad errors are handled without inventing completion.

The provider controls fill and eligibility. Basic Launch and other restricted
sessions may disable ads; source integration is not evidence of live revenue.
See [video ads](https://docs.crazygames.com/sdk/video-ads/) and
[banners](https://docs.crazygames.com/sdk/banners/).

## Identity, friends and account scope

| API surface | Consumer or explicit boundary |
| --- | --- |
| `user.isUserAccountAvailable`, `getUser`, `showAuthPrompt` | Native display name/avatar and optional login; no mandatory game account. |
| `user.addAuthListener`, `removeAuthListener` | Retire old session synchronously, reconstruct from the provider-selected save. Provider Data Module login also reloads the game. |
| `user.listFriends({page,size})` | Optional signed-in menu panel with ten friends per page, next/previous controls, loading/error/empty states. No fabricated online status or invite functionality. |
| `user.getUserToken({signingKeyType:'IN_GAME_AUTH'})` | Not emitted: no backend authentication consumer in this target. Future backend must verify JWKS signature, expiry and the actual game ID; display IDs are not credentials. |
| `user.showAccountLinkPrompt()` | Not emitted: there is no cross-platform account linking here. Required permission UI if real linking is added. |

Friends never authorize access to saves or resources. Async results are discarded
when their session/view retires. The account remains the provider's account, not
an alias for the Firebase-backed versions. See the official
[user module](https://docs.crazygames.com/sdk/user/).

## Leaderboard support, gated by real provider activation

`user.submitScore({score, encryptedScore})` has a real committed-win consumer.
It reports an absolute total-wins score, coalesces requests, observes the configured
cooldown and encrypts the same score with AES-GCM and a fresh 12-byte IV.
It rechecks the account session after encryption and never submits as a guest or
offline. [Configuration and activation evidence](leaderboard-integration.md)
are validated before builds and packaging.

The checked-in configuration is disabled, with no game ID or key. Its submission
code is absent from the production bundle. CrazyGames leaderboards are invitation
only and support one board per game. The official client method has no board-ID
argument. The client encryption key provides obfuscation, not server authority;
the provider masks validation responses, so a resolved call is not rank acceptance.
See [leaderboard availability/configuration](https://docs.crazygames.com/sdk/leaderboards/)
and [the client contract](https://docs.crazygames.com/sdk/leaderboards-client/).

The separate [server API](https://docs.crazygames.com/sdk/leaderboards-api/) submits
validated scores using a private game API key and server-verified user IDs.
It is not bundled into this client-only build. It becomes appropriate if the
CrazyGames game gains authoritative online scoring.

## Multiplayer and purchases are separate feature work

| Official surface | Why it is not enabled in this solo build |
| --- | --- |
| `game.isInstantMultiplayer`, `updateRoom`, `leftRoom` | Require real joinable game sessions and accurate room presence. The SDK does not create a multiplayer backend. |
| `game.inviteParams`, `getInviteParam`, `inviteLink`, `addJoinRoomListener`, `removeJoinRoomListener` | Require validating a real destination, joining it and maintaining membership. Sending invitations to a solo menu would misrepresent the experience. |
| `showInviteButton`, `hideInviteButton`, old `isInstantJoin` | Superseded/deprecated; use room APIs and `isInstantMultiplayer` for future multiplayer. |
| `user.getXsollaUserToken`, `store.isAvailable`, Xsolla catalog/payment/inventory, `analytics.trackOrder('xsolla', order)` | Purchases are invitation only, require provider-issued project configuration, signed-in account eligibility, real products, and verified inventory/webhook fulfillment. No credentials, SKUs or purchase receipts are fabricated. |

See the official [multiplayer integration](https://docs.crazygames.com/sdk/game/)
and [in-game purchase contract](https://docs.crazygames.com/sdk/in-game-purchases/).
Native-platform purchases must also obey the SDK store-availability flag.
No payment UI, account-link button or multiplayer advertisement is shown.

## Remaining acceptance work

The expanded candidate needs ordinary browser play and the actual hosted SDK
preview, including reward success/error, visibility during ads, login/account
change, save retry, banner visibility/cleanup, friends paging and provider mute.
Previous local evidence belongs to the old candidate and does not validate this
expansion. Leaderboard activation and IAP invitations remain provider decisions.
The current portal is awaiting a manual folder-selection handoff; no old artifact
should be submitted as though it contains these changes.
