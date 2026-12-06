# Riddle Quest documentation

Project documentation lives in this folder. Platform documentation belongs in `docs/<platform>/`. Documentation for shared modules and operations belongs in `docs/common/<module>/`. Keep each module's evidence and documentation assets with its documents.

Start with the [project setup guide](common/project/README.md), [platform source ownership](common/architecture/platform-layout.md), [shared feature folders](common/architecture/shared-source-layout.md), [Functions source organisation](common/architecture/functions-source-layout.md), or [shared module index](common/README.md).

The [security policy](common/security/SECURITY.md) describes transport encryption, Android development exceptions and the limits of browser payload concealment.

## Platforms

| Platform | Documentation |
| --- | --- |
| Android / Google Play | [Android documentation](android/README.md), [attestation investigation](android/evidence/android-attestation-diagnostic-2026-11-29.md), [separate Expo mobile branch](https://github.com/Roobs-World/riddle-quest-admin/blob/android-expo/docs/android/expo-branch.md), historical Expo [build](android/evidence/android-expo-local-build-2026-11-29.md) and [partial device acceptance](android/evidence/android-expo-device-partial-2026-11-29.md) |
| Jest | [Jest documentation](jest/README.md) |
| Facebook Instant Games | [Current review and publication status](facebook/evidence/facebook-general-review-approved-2026-11-29.md), [setup guide](facebook/facebook-setup-guide.md), [Facebook documentation](facebook/README.md) |
| Reddit Devvit Web | [Game and review guide](reddit/README.md), [operations](reddit/reddit-games-operations.md), [progress](reddit/reddit-games-progress.html) |
| YouTube Playables | [YouTube documentation](youtube/README.md) |
| Netflix candidate | [Candidate build guide](netflix/README.md) |
| Yahoo candidate | [Candidate build guide](yahoo/README.md) |
| GameSnacks | [Build and handoff guide](gamesnacks/README.md) |
| AirConsole | [TV/phone candidate and release guide](airconsole/airconsole-release.md), [private record preparation](airconsole/candidate-preparation-2026-12-04.md), [6 December local verification](airconsole/local-verification-2026-12-06.md), [native-break integration](airconsole/native-break-integration-2026-12-06.md) |

Other web destinations use the [shared release guides](common/releases/README.md) and [platform integration matrix](common/architecture/platform-integration-matrix.md).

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

Playgama has a [dedicated Bridge release guide](playgama/playgama-release.md), covering native lifecycle, player storage, safe interstitial boundaries and the real project configuration gate.
Its [curated-content review](playgama/content-review-2026-11-30.md) and [audio asset provenance](playgama/audio-assets.md) record the target-specific content and licensed recordings used for the QA candidate.
The [corrected QA-candidate review](playgama/qa-candidate-review-2026-11-30.md) separates addressed source issues from pending provider and device acceptance.
The [QA upload report](playgama/qa-upload-2026-11-30.md) binds the replacement archive to successful automatic processing and Bridge detection while recording the remaining certification, covers and publication gates.
