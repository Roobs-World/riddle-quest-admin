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

| Official API | Actual consumer |
| --- | --- |
| `SDK.init`, `environment` | Loads the fixed official v3 script once, awaits initialization and refuses unsupported host environments. No fake SDK or fallback save is used. |
| `data.getItem`, `data.setItem` | Loads the single game-save key before permitting writes. The SDK selects guest or signed-in storage and manages cloud synchronization. A synchronous accepted write is not a cloud durability receipt. |
| `user.isUserAccountAvailable`, `getUser`, `showAuthPrompt`, auth listeners | Displays native username/avatar, offers native login where available, and synchronously retires the old authority before an account-generation replacement. Display identity never authenticates a backend request. |
| `user.systemInfo.locale` | Selects the supported bundled game language. |
| `game.settings.muteAudio`, settings listeners | Enforces host mute across the existing audio port; background, ads and login also pause interaction and disable audio. |
| `game.loadingStart`, `loadingStop` | Brackets the owned save/content startup and interrupted loading sessions. |
| `game.gameplayStart`, `gameplayStop` | Observes actual playable-round boundaries and native ad/login interruptions. Deduplicates transitions. Browser visibility pauses the game but does not emit duplicate focus telemetry, which CrazyGames handles itself. |
| `game.happytime` | Celebrates a saved win that unlocks an achievement, rather than every level. |
| `game.reportGameCompletedPercentage` | Reports committed classic progress against the actual content length at load and after changes; 100 means finishing the classic sequence. Daily play remains replayable. |
| `game.setGameContext`, `clearGameContext` | Supplies only mode, classic level and locale for support feedback; no answers, input text, credentials or personal identity. |
| `game.isOfflineMode` | Suppresses unavailable login and ad opportunities in the provider's offline mode. |
| `ad.requestAd("midgame")` and callbacks | Offers a natural break after a saved win/loss. Interaction pauses from the request; audio mutes only when `adStarted` fires. Both recover on finish or error while respecting the latest host mute, visibility and session state. No ad callback grants coins or other rewards. |

CrazyGames owns guest-to-account migration and reload behavior. The app never
copies another account's save, uses `__dangerousUserId` as authorization, or keeps
an independent localStorage fallback. SDK Data Module failures remain visible as
save failures instead of silently discarding progress.

Ad serving is controlled by CrazyGames: **Basic Launch has no monetization**.
These native calls do not establish Full Launch selection or ad delivery.
There are no Google ad scripts, rewarded grants, banners, purchases or ad-blocker
restrictions. Rewarded ads require a separately designed optional reward flow;
leaderboards need configured boards and an appropriate score trust contract;
multiplayer invitations require a real multiplayer mode. Those services are not
invented just to increase API coverage.

## Build and immutable package

```sh
pnpm build:crazygames
pnpm audit:crazygames-artifact
pnpm release:crazygames
```

The last command requires the exact `deploy/crazygames` branch and a clean commit.
It builds from that commit, verifies the full file/dependency inventory, rejects
foreign SDKs, server code, credentials and unapproved direct network calls, then
writes a locked, immutable ZIP/receipt before updating the convenience paths:

- `platforms/web/crazygames/build/build-crazygames.zip`
- `platforms/web/crazygames/build/build-crazygames.zip.manifest.json`
- `platforms/web/crazygames/build/.crazygames-release-receipts/`

Each receipt binds the source commit, archive digest, complete runtime file
digests, content digest and bundler dependency evidence. Rebuilding `dist` does
not delete receipts. Packaging performs no upload or account operation.

Build/type/content/dependency/artifact checks do not establish hosted behavior.
Unit tests and browser harnesses run only when the owner explicitly requests
them, consistent with repository instructions.

## Portal settings and release acceptance

1. Complete the developer account and review the applicable non-exclusive terms.
2. Create the Riddle Quest submission and upload the exact retained ZIP.
3. Set Progress Save to **Yes, using the Data Module from the CrazyGames SDK**.
   The SDK disables the data module without this setting; do not bypass it.
4. Supply controls, game description and required cover/video assets. Identify
   the release as the classic/daily solo game, without purchases or multiplayer.
5. In the real CrazyGames preview, verify startup, gameplay events, saved return,
   guest login, pre-existing-account saves, logout, locale, provider mute,
   achievement celebration and ad success/error/no-fill transitions. Bind the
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
