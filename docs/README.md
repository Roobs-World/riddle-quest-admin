# Riddle Quest documentation

Project documentation lives in this folder. Platform documentation belongs in `docs/<platform>/`. Documentation for shared modules and operations belongs in `docs/common/<module>/`. Keep each module's evidence and documentation assets with its documents.

Start with the [project setup guide](common/project/README.md), [platform source ownership](common/architecture/platform-layout.md), [shared feature folders](common/architecture/shared-source-layout.md), [Functions source organisation](common/architecture/functions-source-layout.md), or [shared module index](common/README.md).

The [security policy](common/security/SECURITY.md) describes transport encryption, Android development exceptions and the limits of browser payload concealment.

## Platforms

| Platform | Documentation |
| --- | --- |
| Android / Google Play | [Android documentation](android/README.md) |
| Facebook Instant Games | [Statistics banner fix](facebook/evidence/facebook-statistics-banner-fit-2026-11-29.md), [Connected Android follow-up](facebook/evidence/facebook-connected-device-followup-2026-11-29.md), [Pending App Review and remaining gates](facebook/evidence/facebook-owner-app-review-pending-2026-11-29.md), [Production 29 and publication status](facebook/evidence/facebook-production-version-29-2026-11-29.md), [all ad formats](facebook/evidence/facebook-all-ads-production-29-2026-11-29.md), [WEB submission packet](facebook/facebook-web-submission.md), [data-handling inventory](facebook/evidence/facebook-data-handling-inventory-2026-11-29.md), [setup guide](facebook/facebook-setup-guide.md), [Facebook documentation](facebook/README.md) |
| Reddit Devvit Web | [Game and review guide](reddit/README.md), [operations](reddit/reddit-games-operations.md), [progress](reddit/reddit-games-progress.html) |
| YouTube Playables | [YouTube documentation](youtube/README.md) |
| Netflix candidate | [Candidate build guide](netflix/README.md) |
| Yahoo candidate | [Candidate build guide](yahoo/README.md) |
| GameSnacks | [Build and handoff guide](gamesnacks/README.md) |

This `facebook` branch uses the Facebook entry and excludes the Jest browser client/SDK. The owner requires Firebase and all provider server modules to remain unchanged, so the existing [Jest backend source](jest/jest-backend-operations.md) is preserved outside the Facebook artifact. Non-Firebase Jest manager routes and monitoring probes have been removed from this branch without deploying those services. Older browser build/upload commands are unavailable here; dated client evidence retains its historical scope. Jest unit-test tooling remains.

Other web destinations use the [shared release guides](common/releases/README.md) and [platform integration matrix](common/architecture/platform-integration-matrix.md).

## Monitoring

The background Sentry worker has its own [runbook](sentry-worker/README.md) and [evidence](sentry-worker/evidence/).

Game action events, Google Analytics consent and platform reporting boundaries are documented in [Google Analytics and action events](common/observability/google-analytics.md).

The Settings toggle and universal provider contract are documented in [Notifications](common/notifications/README.md). [Firebase enrollment](common/notifications/firebase-enrollment.md) covers account-owned device registration across platform adapters. The [management service guide](common/notifications/service.md) covers the Vercel website and API, Supabase database and calendar scheduling. [Facebook API coverage](facebook/facebook-instant-games-operations.md#facebook-branch-api-coverage) describes the manager-owned A2U route. [Supabase FCM delivery](common/notifications/supabase-fcm.md) describes the Edge Function transport and its rollout.

Multiplayer fallback names and AI leaderboard totals are documented in [Multiplayer AI opponents](common/hosted/multiplayer-ai-opponents.md).

Leaderboard requests, page caching and loading behavior are documented in [Leaderboard pages](common/leaderboards/README.md).

The shared catalog, localized collections and unlock authority are documented in [Achievements](common/progression/achievements.md).

Coin earnings, help prices and balance evaluation are documented in [Coin economy](common/core/game-economy.md), with historical comparison in the [Jest sandbox balance reconciliation](jest/evidence/coin-balance-reconciliation-2026-11-26.md).

## Documentation placement

Move callers and links with a document so it has one canonical location. Add shared module documentation beneath `common/`, and provider-specific documentation beneath that provider's folder.

The root `readme.md` and `SECURITY.md` are discovery links. `AGENTS.md` and `.agents/` contain agent guidance and retain their tool-discovered locations. Third-party license notices stay beside the runtime artifacts that distribute them.
