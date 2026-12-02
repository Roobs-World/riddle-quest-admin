# Platform backend deploy plan — 1 December 2026

This plan prepares `backend/platform-integrations` for an owner-approved, explicitly listed Firebase Functions deployment. **Nothing was deployed.** The owner's Firebase freeze recorded in the Facebook evidence remains in force until the owner lifts it.

## Source state

- Union `513774f42` plus copy-audit fix `768dc713f` and the shared guest-bot recovery for expired public searches (`9e00c1172`, cherry-picked from `909781d18`, already on the Facebook and Reddit branches).
- Main has no `firebase-functions` commits after the union baseline `b5a942a6a`.
- Audits passed on 1 December 2026 under Node 22.23.2: platform layout, functions directory layout, module cycles (358 modules), TypeScript compile, deployment artifact (719 upload files), function capacity (zero warm instances) and the union audit (103 unchanged baseline exports + 31 additions, exact reviewed provider files).
- The 27 November Facebook comparison found the active `getFacebookClientConfiguration` source older than the baseline: it lacks subscription-based ad suppression. Deploying this union restores that check rather than removing live behaviour.
- A paused, uncommitted edit set in the `riddle-quest-backend-platforms` checkout (CrazyGames exchange/provision/deletion, Discord join and a new Discord binding module) changes reviewed provider files and fails the union audit. It is excluded from this plan pending separate review.

## Endpoints

[`platform-integration-deploy-endpoints-2026-12-01.json`](platform-integration-deploy-endpoints-2026-12-01.json) lists all 134 endpoints with regions, runtime, trigger class and secret **names**. Deploy them by explicit name (`firebase deploy --only functions:<name>,...`), never with a blanket deploy or `--force`.

Preserve these deployed legacy functions untouched (absent from source): `blockLiveRaceOpponent`, `listLiveRaceHistoryPage`, `reportLiveRaceOpponent`, `sendAndroidDailyReminders`, `setLiveRacePushSubscription`.

## Secrets

Read-only Secret Manager metadata on 1 December 2026 shows every required secret name present except:

- `CRAZYGAMES_UID_SECRET`
- `CRAZYGAMES_XSOLLA_WEBHOOK_SECRET`
- `DISCORD_BOT_TOKEN`
- `DISCORD_CLIENT_SECRET`
- `DISCORD_UID_SECRET`
- `GAMEJOLT_PRIVATE_KEY`
- `GAMEJOLT_UID_SECRET`
- `GAMEPIX_UID_SECRET`

The four `*_UID_SECRET` values are random server-generated keys; the Game Jolt private key, Discord bot token/client secret and CrazyGames Xsolla webhook secret come from each provider's dashboard. Create them before deploying the endpoints that bind them, or exclude those endpoints from the first deployment.

## Remaining gates before deployment

1. Owner lifts the Firebase freeze and approves this endpoint list.
2. Missing secrets above exist (or their endpoints are deferred).
3. Firestore TTL policies: `crazyGamesIdentityRateLimits.expiresAt`, `webIdentityChallenges.expiresAt`, `webIdentityRateLimits.expiresAt`, `gamePixRateLimits.expiresAt`.
4. Capture current revisions, regions and non-secret configuration before replacement; keep zero warm instances.
5. After deployment, verify Jest and web sign-in, purchases and races before activating CrazyGames, Game Jolt or GamePix online configuration.

## Deployment result — 1 December 2026

The owner lifted the Firebase freeze and approved deployment. The backend union at `e1fe18af7` was deployed to `riddle-quest-ec2b2` at about 21:00 UTC by explicit name (`firebase deploy --only functions:<125 names>`, Node 22, non-interactive).

- **Deployed:** 125 endpoint names (172 regional instances), including the new CrazyGames identity/commerce, GamePix gateway, `discordStorage`, `discordCommerceWebhook` and `cleanDiscordEphemeralRecords` endpoints. All 178 instances report `ACTIVE`; all 179 Cloud Run services serve their latest ready revision.
- **Transient quota errors:** Cloud Functions and Cloud Run per-minute write quotas returned 429 for about 30 services at 20:59 UTC. The CLI retried and each service received a new revision at 21:00 UTC; the deploy exited 0.
- **Untouched legacy functions:** `blockLiveRaceOpponent`, `listLiveRaceHistoryPage`, `reportLiveRaceOpponent`, `sendAndroidDailyReminders`, `setLiveRacePushSubscription`.
- **Deferred (not deployed):** `beginDiscordAuthorization`, `exchangeDiscordIdentity`, `joinDiscordActivityRace`, `getDiscordCommerceConfiguration`, `reconcileDiscordEntitlements`, `processDiscordCommerceEvents`, `exchangeGameJoltIdentity`, `gameJoltNative`, `crazyGamesXsollaWebhook`.
- **Secrets:** `CRAZYGAMES_UID_SECRET`, `DISCORD_UID_SECRET`, `GAMEJOLT_UID_SECRET` and `GAMEPIX_UID_SECRET` were created with random values. The Firebase CLI requires every declared secret to exist even when its endpoints are excluded, so with owner approval `DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_SECRET`, `GAMEJOLT_PRIVATE_KEY` and `CRAZYGAMES_XSOLLA_WEBHOOK_SECRET` hold random **placeholder** values labelled `placeholder=true`. No deployed endpoint binds them. Before deploying the nine deferred endpoints, set the real provider values with `firebase functions:secrets:set <NAME>`.
- **TTL policies:** all four required `expiresAt` policies are `ACTIVE`.
- **Smoke checks:** the standalone web game and the Jest listing return HTTP 200; public HTTP endpoints reject unauthenticated GETs as expected. Signed-in web/Jest play, purchases and races have not yet been exercised end to end after this deploy.
- **Rollback:** redeploy the affected endpoints by name from `deploy/web` at `0340e79b2`.

## CrazyGames configuration — 1 December 2026, about 21:25 UTC

- Production Functions environment now sets `CRAZYGAMES_GAME_ID=190927` (verified from User Token claims), `CRAZYGAMES_GAME_ORIGINS=https://riddle-quest-edo.game-files.crazygames.com` (observed draft iframe origin) and `CRAZYGAMES_FIREBASE_APP_ID` to the public web app the `deploy/crazygames` client is built with.
- The ten CrazyGames endpoints were redeployed by name (11 regional instances); the deploy completed and no errors were logged afterwards. An unauthenticated call to `getCrazyGamesClientConfiguration` is rejected as expected.
- Still disabled: `CRAZYGAMES_COMMERCE_ENABLED` (Store not activated; Xsolla webhook undeployed) and `CRAZYGAMES_REWARDED_CONTINUE_ENABLED` (rewarded ads are Facebook-only).
- Next: set `VITE_CRAZYGAMES_GAME_ID=190927` on `deploy/crazygames`, build the authenticated release, and verify a hosted QA-preview sign-in before any upload.
- Any later deployment of these endpoints must carry the same three variables, or they will fail closed again.
- GamePix stays disabled (`GAMEPIX_HOSTED_ENABLED` unset) until the approved Player's exact origin is observed.

## Shared-function environment refresh — 2 December 2026, about 02:00 UTC

The first CrazyGames QA sign-in showed `getRaceAccess` failing with HTTP 500: shared functions validate CrazyGames accounts against `CRAZYGAMES_GAME_ID`, but only the ten CrazyGames-named endpoints had been redeployed after the variables were added. All 125 endpoint names were redeployed so every function carries the same environment. Code updates succeeded for all 172 instances; four invoker-policy calls hit quota but the existing `allUsers` invoker bindings remained. Afterwards the QA preview's backend calls (identity, profile, Classic, Daily, presence, race access, matchmaking and live race updates) all returned 200. **Any future environment change must be followed by a redeploy of every endpoint, not only the provider-named ones.**

## GamePix gateway activation — 2 December 2026

The GamePix player origin `https://h5.gamepix.com` was observed in the draft 1DE8SQ preview. The production environment now sets `GAMEPIX_HOSTED_ENABLED=true` and `GAMEPIX_GAME_ORIGINS=https://h5.gamepix.com`, and all 125 endpoints were redeployed by name so shared functions read the same environment (172 updates, no errors).

Verified from outside: the gateway answers the preflight for `https://h5.gamepix.com` (204 with that origin allowed), returns `authentication-required` to unauthenticated requests, and returns 403 to other origins. Signed-in identity, saves, gameplay and race access through a real GamePix player session are not yet verified.

## Daily difficulty fallback — 2 December 2026

Production logs showed 94 of 100 recent Daily quality-review rejections failed only the exact-`medium` difficulty check, and Italian repeatedly exhausted all three attempts (Sentry RIDDLE-QUEST-11). Owner-approved fix `9af9a16c1` (branch `fix/daily-final-attempt-difficulty`) keeps medium as the target but lets the final attempt accept a riddle rated easy when every content check passes. Only `dailyChallengeScheduler` was redeployed (revision `dailychallengescheduler-00061-rek`, ready). The next scheduled run is 00:00 UTC on 3 December; today's missing Italian Daily is not regenerated unless the job is run manually.
