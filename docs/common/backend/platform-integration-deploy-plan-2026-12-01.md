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
