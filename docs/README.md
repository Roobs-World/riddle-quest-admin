# Riddle Quest documentation

Project documentation lives in this folder. Platform documentation belongs in `docs/<platform>/`. Documentation for shared modules and operations belongs in `docs/common/<module>/`. Keep each module's evidence and documentation assets with its documents.

Start with the [project setup guide](common/project/README.md), [platform source ownership](common/architecture/platform-layout.md), [shared feature folders](common/architecture/shared-source-layout.md), [Functions source organisation](common/architecture/functions-source-layout.md), or [shared module index](common/README.md).

The [security policy](common/security/SECURITY.md) describes transport encryption, Android development exceptions and the limits of browser payload concealment.

## Platforms

| Platform | Documentation |
| --- | --- |
| Android / Google Play | [Android documentation](android/README.md), [bare release reconciliation](android/bare-release-reconciliation-2026-12-06.md), [native AdMob preparation](android/admob-native-integration-2026-12-06.md), [attestation investigation](android/evidence/android-attestation-diagnostic-2026-11-29.md), [separate Expo mobile branch](https://github.com/Roobs-World/riddle-quest-admin/blob/android-expo/docs/android/expo-branch.md), historical Expo [build](android/evidence/android-expo-local-build-2026-11-29.md) and [partial device acceptance](android/evidence/android-expo-device-partial-2026-11-29.md) |
| Jest | [Jest documentation](jest/README.md) |
| Standalone web | [Google H5 consumer repair, disabled candidate and approval gates](web/google-h5-consumer-2026-12-06.md) |
| Facebook Instant Games | [Current review and publication status](facebook/evidence/facebook-general-review-approved-2026-11-29.md), [setup guide](facebook/facebook-setup-guide.md), [Facebook documentation](facebook/README.md) |
| Reddit Devvit Web | [Game and review guide](reddit/README.md), [operations](reddit/reddit-games-operations.md), [progress](reddit/reddit-games-progress.html) |
| Discord Activities | [Commerce queue instrumentation and release gates](discord/commerce-queue-health-2026-12-06.md) |
| YouTube Playables | [YouTube documentation](youtube/README.md) |
| Netflix candidate | [Candidate build guide](netflix/README.md) |
| Yahoo candidate | [Candidate build guide](yahoo/README.md) |
| Yandex Games | [Partial native source integration and remaining release gates](yandex/source-checkpoint-2026-12-04.md) |
| GameSnacks | [Build and handoff guide](gamesnacks/README.md), [early-access interest and remaining gates](gamesnacks/early-access-interest-2026-12-04.md) |
| PlayKovo | [Approved public launch and artifact evidence](playkovo/public-release-2026-12-04.md) |
| GameDistribution | [Approved account, private draft and sealed candidate](gamedistribution/account-draft-candidate-2026-12-04.md) |
| GamePush | [Initial review request and distribution boundary](gamepush/initial-review-preparation-2026-12-04.md) |
| World App Mini Apps | [Developer setup and persisted metadata](world/evidence/developer-setup-2026-12-04.json), [integration gaps](world/integration-gap-2026-12-04.md) |
| Game Jolt | [Private draft and unapplied backend audit](gamejolt/evidence/backend-preparation-2026-12-04.json) |
| MiniPay | [Current intake route](minipay/intake-route-2026-12-04.md), [prepared screenshots](minipay/screenshot-handoff-2026-12-04.md), [unsent intake draft](minipay/intake-draft-2026-12-04.md) |
| Poki | [Prepared initial pitch and screenshot gate](poki/initial-pitch-2026-12-04.md) |
| WGPlayground | [Registration agreement decision](wgplayground/registration-agreement-gate-2026-12-04.md) |
| AirConsole | [Native-break candidate and local checks](airconsole/native-break-candidate-2026-12-06.md), [earlier private game and TV/phone candidate](airconsole/private-candidate-2026-12-04.md) |
| Zoom | [Private developer draft](zoom/evidence/developer-draft-2026-12-04.json), [sealed SDK candidate and release gates](zoom/evidence/sealed-candidate-2026-12-04.json) |
| Y8 | [Account confirmation and profile gate](y8/evidence/account-onboarding-2026-12-04.json) |
| Miro | [Existing account and developer-terms decision](miro/evidence/developer-terms-gate-2026-12-04.json) |

Other web destinations use the [shared release guides](common/releases/README.md) and [platform integration matrix](common/architecture/platform-integration-matrix.md).

The [deployment progress tracker](common/releases/deployment-progress.html) records
each target's branch, API integration, account, build, submission and public-release
status. See its [update guide](common/releases/deployment-progress.md),
[website progress maintenance](common/releases/website-progress.md) and
[branch policy](common/releases/deployment-branches.md) for the current rollout.

Kongregate has a [dedicated SDK release guide](kongregate/kongregate-release.md)
and [prepared store listing](kongregate/store-listing.md).

## Monitoring

The background Sentry worker has its own [runbook](sentry-worker/README.md) and [evidence](sentry-worker/evidence/).

Game action events, Google Analytics consent and platform reporting boundaries are documented in [Google Analytics and action events](common/observability/google-analytics.md).

The Settings toggle and universal provider contract are documented in [Notifications](common/notifications/README.md). [Firebase enrollment](common/notifications/firebase-enrollment.md) covers account-owned device registration across platform adapters. The [management service guide](common/notifications/service.md) covers the Vercel website and API, Supabase database and calendar scheduling. [Jest SDK delivery](common/notifications/platform-delivery.md#jest) describes the manager-owned daily plan. [Supabase FCM delivery](common/notifications/supabase-fcm.md) describes the Edge Function transport and its rollout.

Multiplayer fallback names and AI leaderboard totals are documented in [Multiplayer AI opponents](common/hosted/multiplayer-ai-opponents.md).

Leaderboard requests, page caching and loading behavior are documented in [Leaderboard pages](common/leaderboards/README.md).

The shared catalog, localized collections and unlock authority are documented in [Achievements](common/progression/achievements.md).

Coin earnings, help prices and balance evaluation are documented in [Coin economy](common/core/game-economy.md), including the [Jest sandbox balance reconciliation](jest/evidence/coin-balance-reconciliation-2026-11-26.md).

## Documentation placement

Move callers and links with a document so it has one canonical location. Add shared module documentation beneath `common/`, and provider-specific documentation beneath that provider's folder.

The root `readme.md` and `SECURITY.md` are discovery links. `AGENTS.md` and `.agents/` contain agent guidance and retain their tool-discovered locations. Third-party license notices stay beside the runtime artifacts that distribute them.

The [marketing kit](common/marketing/README.md) includes [daily update drafts and chat approval](common/marketing/daily-updates.md) for the Roobs World Facebook Page.

The [business and funding plans](common/funding/README.md) include the current investor and partner plan toward £10,000 in monthly business revenue, its financial scenarios, and the superseded May 2026 funding pack.
