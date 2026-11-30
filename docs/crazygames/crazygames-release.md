# CrazyGames release

The dedicated branch is `deploy/crazygames`. The owner subsequently requested the
full online game and shop, so the earlier guest-only upload candidate is
historical evidence. It must not be submitted as the expanded release.
Registration, a package, hosted acceptance and public availability are separate
release states.

## Game and SDK scope

Guests can play Classic/Daily with 180 bundled classic riddles and 16 languages.
Native sign-in switches to the existing authoritative game through a dedicated
verified CrazyGames identity: online game/economy, recorded/live races, private
invitations, history/rematches, account deletion and opt-in presence. Guest coins
and results are not imported into the backend, and automatic account merging is
not offered. Signed-in players see an honest unavailable state if online
configuration or identity exchange is unavailable.

The [SDK inventory](sdk-api-inventory.md) records real consumers for loading,
gameplay, audio/settings, Data Module saves, native authentication/friends,
rooms/invites, ads/banners, configured leaderboard submission and native Store.
The [online runbook](online-integration.md), [shop runbook](commerce.md) and
[leaderboard setup](leaderboard-integration.md) separate shipped source from
provider activation. Native Store and leaderboards remain invitation/configuration
gated. Strict instant-multiplayer placement is not ready: its launch hint opens
the race lobby but does not automatically create a room.

CrazyGames Data owns guest progress and signed-in preferences/recovery keys.
The backend owns online outcomes, currency and paid grants. SDK synchronous save
acceptance is not a cloud durability receipt. Account retirement prevents stale
callbacks from saving, granting or publishing into a different account.

Basic Launch has no monetization. Guest rewarded hints require SDK completion
and the same reserved local save; online rewarded continuation additionally
requires an eligible authoritative game session and the real server switch.
Result-boundary midgame requests respect verified ad removal. Source calls do
not establish live ads, Full Launch selection or payment availability.

## Build and immutable package

```sh
pnpm build:crazygames
pnpm audit:crazygames-artifact
pnpm release:crazygames
```

Engineering compilation is allowed before a portal game ID exists. For interim
verification, set `CRAZYGAMES_BUILD_OUT_DIR` to an external temporary directory;
leave the previous manually selected upload folder untouched.

The portal can require an initial upload before issuing a game ID. The packager's
explicit `--portal-bootstrap` mode produces a separately identified setup artifact
only while that ID is missing. Its seal and ZIP identify the setup purpose; it is
not eligible for review submission. Obtain the real game ID, configure the target,
then make a normal full release package for hosted acceptance and submission.

Release packaging requires the exact branch, clean committed source and the real
online configuration checked by `check-crazygames-online.mjs`. Provide the actual
CrazyGames game ID and consistent public Firebase project/app/region settings.
The [shared game ID policy](game-id-contract.md) preserves its exact opaque value;
passing syntax validation is not evidence that a draft UUID is the assigned ID.
Never put backend secrets, webhook secrets or a private game API key into Vite
environment values. Optional paid-commerce and leaderboard activation each have
their own provider settings and evidence requirements.

The packager builds and audits a source-bound candidate, including complete file
and dependency inventory, content/locales and the provider-specific network/runtime
boundary. It writes the retained upload folder, ZIP and manifest/receipt:

- `platforms/web/crazygames/build/candidates/<sourceCommit>/dist/`
- `platforms/web/crazygames/build/build-crazygames.zip`
- `platforms/web/crazygames/build/build-crazygames.zip.manifest.json`
- `platforms/web/crazygames/build/.crazygames-release-receipts/`

The previous `build/dist` remains untouched. Sealed candidate folders cannot be
rebuilt in place and are reused only when their recorded source, inventory and
dependency evidence match. The current portal rejects ZIP files: select the exact
folder printed by the packager; retain its ZIP for integrity and history.

Receipts bind source commit, archive/file digests, content and dependency evidence.
Packaging performs no upload. Build/type/static checks do not establish browser
or provider behavior. Do not run unit tests or browser harnesses without the
owner's explicit request; ordinary authorized hosted verification is separate.

## Deployment and acceptance

1. Create the real portal game and record its ID. Enable Progress Save as
   **Yes, using the Data Module from the CrazyGames SDK**. Do not bypass this
   setting with another local save authority.
2. Configure and deploy the provider-specific backend with actual game/app/origin
   values, authentication secret, required indexes/rules and bounded rewarded
   settings. Follow the online/commerce runbooks; keep unprovisioned services
   disabled. A native display ID is never a backend credential.
3. Build/package the clean source only after the online release guard passes.
   Upload the retained candidate folder and genuine required assets. Describe
   guest solo and signed-in online features honestly; do not claim Store,
   leaderboard, instant-entry or ads are active before provider acceptance.
4. Verify the exact hosted candidate: startup, default locale/onboarding, guest
   save/return, login/account transitions, verified online profile, deletion and
   stale-token handling, two-player public/private races, invitation join/resume,
   history/rematch, audio/mute, consent-based presence, friends, reward/error/no-fill
   behavior, result-boundary ads, banner fit and cleanup, and provider offline
   restrictions. Bind observations to source/hash and preview URL.
5. Once invited and provisioned, separately verify personalized catalog, native
   checkout, signed fulfillment/refunds and uncertain-order recovery. Leaderboard
   activation also requires its actual configured game/key and hosted acceptance.
6. Submit Basic Launch review when all required checks/assets pass. Record the
   actual portal receipt/state. Upload or submission alone is not a public launch;
   Full Launch and monetization require provider selection/acceptance.

Current browser control remains with the user for the earlier manual handoff.
Do not resume that older upload or claim new browser evidence until control has
returned and the expanded candidate is ready.

## Official contracts reviewed on 30 November 2026

- [SDK initialization](https://docs.crazygames.com/sdk/intro/)
- [Data Module](https://docs.crazygames.com/sdk/data/)
- [User identity, tokens and friends](https://docs.crazygames.com/sdk/user/)
- [Game lifecycle, settings and multiplayer](https://docs.crazygames.com/sdk/game/)
- [Video ads](https://docs.crazygames.com/sdk/video-ads/)
- [Banners](https://docs.crazygames.com/sdk/banners/)
- [Native Store beta](https://docs.crazygames.com/sdk/store/)
- [In-game purchase program](https://docs.crazygames.com/sdk/in-game-purchases/)
- [Leaderboards](https://docs.crazygames.com/sdk/leaderboards/)
- [Technical requirements](https://docs.crazygames.com/requirements/technical/)
- [Publishing requirements](https://docs.crazygames.com/requirements/intro/)
