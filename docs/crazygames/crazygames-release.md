# CrazyGames release

The owner requested a dedicated `deploy/crazygames` branch on 30 November 2026.
This branch contains a real CrazyGames SDK v3 build, replacing the neutral review
ZIP previously assigned to this target. New account registration is owned by the
release coordinator. Registration, a package, and SDK source support are separate
from a reviewed or public game.

## Scope and supported APIs

This release preserves the existing distributor game's classic and daily solo
modes, 180 classic riddles and 16 bundled languages. The cross-platform Firebase
account, economy, purchases, multiplayer races, messaging and notifications are
not in this artifact. Its progress belongs to the CrazyGames game. This is not a
claim of parity with the Firebase-backed Jest, Facebook or Reddit versions.

The [current SDK inventory](sdk-api-inventory.md) maps every official v3
module to its real consumer or explicit capability gate. This build supports
Data Module saves, native identity/login, lifecycle/settings/progress/context,
optional rewarded hints, result-dismissal midgame ads, visible menu banners,
and a paginated friends panel. A committed-score leaderboard consumer is
implemented but disabled until the invited game has validated portal settings.
See [leaderboard activation](leaderboard-integration.md).

CrazyGames owns guest-to-account migration and reload behavior. The app never
copies another account's save, uses a display ID as authorization, or keeps an
independent localStorage fallback. SDK Data Module failures remain visible as
save failures. Its synchronous write acceptance is not a cloud durability receipt.

Ad serving is controlled by CrazyGames: **Basic Launch has no monetization**.
These native calls do not establish Full Launch selection or ad delivery.
The optional rewarded hint is granted only after the SDK reports completion
and the same game session commits its reserved hint. Errors do not grant rewards.
The player can continue the core game when ads are blocked or unavailable.

## Build and immutable package

```sh
pnpm build:crazygames
pnpm audit:crazygames-artifact
pnpm release:crazygames
```

The last command requires the exact `deploy/crazygames` branch and a clean commit.
It builds from that commit, verifies the full file/dependency inventory, rejects
foreign SDKs, server code, credentials and unapproved direct network calls, then
writes a source-bound upload folder and locked ZIP/receipt before updating the convenience paths:

- `platforms/web/crazygames/build/candidates/<sourceCommit>/dist/` (folder selected in the portal)
- `platforms/web/crazygames/build/build-crazygames.zip`
- `platforms/web/crazygames/build/build-crazygames.zip.manifest.json`
- `platforms/web/crazygames/build/.crazygames-release-receipts/`

The packager never overwrites the previous `build/dist` folder. Existing candidate
folders are reused only after their sealed inventory and dependency evidence match.
The current portal rejects ZIP files; retain the ZIP for integrity/history, and
select the exact folder printed by the packager for upload.

Each receipt binds the source commit, archive digest, complete runtime file
digests, content digest and bundler dependency evidence. Rebuilding `dist` does
not delete receipts. Packaging performs no upload or account operation.

Build/type/content/dependency/artifact checks do not establish hosted behavior.
Unit tests and browser harnesses run only when the owner explicitly requests
them, consistent with repository instructions.

## Portal settings and release acceptance

1. Complete the developer account and review the applicable non-exclusive terms.
2. Create the Riddle Quest submission and select the exact retained candidate folder.
   The portal rejects archives; do not select the earlier `build/dist` candidate.
3. Set Progress Save to **Yes, using the Data Module from the CrazyGames SDK**.
   The SDK disables the data module without this setting; do not bypass it.
4. Supply controls, game description and required cover/video assets. Identify
   the release as the classic/daily solo game, without purchases or multiplayer.
5. In the real CrazyGames preview, verify startup, gameplay events, saved return,
   guest login, pre-existing-account saves, logout, locale, provider mute,
   achievement celebration, rewarded-hint success/error/account-change behavior,
   midgame requests only after Continue, banner visibility/cleanup, friends paging,
   offline restrictions and ad success/error/no-fill transitions. Bind the
   result to the candidate hash and preview URL.
6. Submit for Basic Launch review. Full Launch and monetization require selection
   and applicable provider acceptance; do not mark either live from an upload.

## Official contracts checked on 30 November 2026

- [SDK v3 initialization and environments](https://docs.crazygames.com/sdk/intro/)
- [Data Module, account behavior and limits](https://docs.crazygames.com/sdk/data/)
- [User, locale and authentication events](https://docs.crazygames.com/sdk/user/)
- [Game lifecycle, settings, completion and support context](https://docs.crazygames.com/sdk/game/)
- [Native video ads and terminal callbacks](https://docs.crazygames.com/sdk/video-ads/)
- [Ad interaction and audio timing requirements](https://docs.crazygames.com/requirements/ads/)
- [Technical requirements and launch stages](https://docs.crazygames.com/requirements/technical/)
- [Publishing and monetization requirements](https://docs.crazygames.com/requirements/intro/)
