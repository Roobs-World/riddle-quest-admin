# Game Jolt target

`deploy/gamejolt` owns this target. It implements Game Jolt Game API 1.2 through the game's HTTPS backend. It is not a provider-neutral archive. Real game configuration, backend deployment and provider-hosted verification are still required before publication.

## Play and authority

Guests play the shared Classic and Daily game with device-local saves. A configured build also offers explicit Game Jolt username/Game Token sign-in, the server-authoritative Classic/Daily game, recorded/live multiplayer, earned-coin hints and progression, and account deletion. Guest balances and answers are never imported into an online account. Paid purchases and in-game advertising are absent.

Native integrations have actual game consumers:

| API | Consumer | Authority |
| --- | --- | --- |
| `users/auth/`, `users/` | Sign-in, account label, friend profiles | Provider-verified immutable user ID; server-derived Firebase UID and generation |
| `friends/` | Signed-in friends menu | Read-only; at most 50 friend profiles |
| `sessions/open/`, `sessions/ping/`, `sessions/close/` | Gameplay/visibility lifecycle, 30-second ping | Active/idle status; close is best effort on page exit, provider expires inactive sessions |
| `data-store/`, `data-store/set/`, `data-store/remove/` | Preferences, recovery UI, deletion | Two fixed personal keys scoped by UID and generation; Firebase remains economy/progression authority |
| `scores/tables/`, `scores/`, `scores/get-rank/` | Native leaderboard/catalog/rank menu | Configured native table; ranking uses the canonical stored total score |
| `scores/add/` | Login/result award reconciliation | Server reads committed profile totals; no client score argument; durable pending/delivered/uncertain/deferred records |
| `trophies/`, `trophies/add-achieved/` | Native achievements menu and award reconciliation | Configured canonical achievement-to-trophy map; at most two pending awards per call |
| `time/` | Native menu provider date | Display only; canonical game calendar remains server-owned |

No arbitrary endpoint, batch signing proxy, global data-store access, destructive trophy tooling, or client-selected score/trophy grant is exposed. Batch and data-store update/list operations add no required game behavior to these consumers. Native leaderboard/trophy history remains a Game Jolt record; account deletion removes the game's Firebase profile and personal recovery keys, not the player's Game Jolt account.

Trophy eligibility parses canonical `UnlockedAchievementSchema` objects (`achievementId`, `unlockedAt`) from the server profile before native writes. It uses their IDs, not client results or string projections. Canonical `PlayerSchema`, completion writes and achievement append logic all use these objects; no documented historical string-array format was found, so malformed/string entries fail closed instead of being treated as earned awards. Native delivery still skips already-delivered entries before applying its bounded pending-work limit.

## Credential and deletion boundary

Game Tokens are native game credentials, **not account passwords**. They stay in the current visit's memory and HTTPS request bodies; they are not written to local storage, persisted by the backend, logged, or placed in URLs. HTML5 query-string auto-login is deliberately absent because the checked primary documentation does not establish its current contract. The private game signing key never enters the client.

Signing follows the official scalar POST construction: exact unsigned HTTPS URL, ascending key names concatenated with raw values, then private game key, SHA-1 digest in the signature query field. Provider responses are bounded to 256 KiB, each call has a 10-second timeout, redirects are rejected, and only documented allowlisted endpoints are callable. A request-wide deadline includes identity proof and all subsequent native calls: 45 seconds for exchange, 90 seconds for gateway; a new call requires 11 seconds remaining. No provider exception/body is logged or forwarded.

Identity verification snapshots the provider record's full update-time epoch before validating the Game Token. The provisioning/deletion transaction requires that epoch unchanged. An older verification cannot cross a deletion, account recreation or credential update. A new generation starts only after canonical and native cleanup complete, explicit recreation is selected, and the submitted provider-verified token differs from the deleted generation's purpose-separated HMAC fingerprint. The user must change their Game Token on Game Jolt before recreation. This is not a JWT issue-time claim; the checked API documentation does not specify token-rotation revocation guarantees.

Deletion fences the provider record and canonical account guard, drains prior operation leases, removes both native personal save keys server-side, and then performs canonical cleanup. Failure leaves deletion pending and blocks gameplay/recreation. Fresh native sign-in exposes a retry to finish that already-requested deletion, including after Firebase Auth removal. Raw credentials are never retained for background cleanup.

Native score API 1.2 has no idempotency parameter. An ambiguous submitted write is marked uncertain and reconciled against the native personal leaderboard marker; it is never blindly sent again. If the matching entry cannot be observed in the bounded 100-entry reconciliation window, operator review is required. A deadline refusal before transmission is deferred and can retry. Trophy delivery checks native achieved state before setting it and advances past delivered entries on subsequent calls.

## Configuration and activation

The authenticated dashboard draft created by the coordinator is game **1124209**, Early Access Riddle Quest, with path `riddle-quest`. Its public ID is committed in `.env.gamejolt`. No private key or backend URL is present. Missing remaining public configuration leaves sign-in hidden and guest play available. The draft design page is `https://gamejolt.com/dashboard/games/1124209/design`; creating this record does not establish package upload or publication.

Public values belong in `platforms/web/gamejolt/.env.gamejolt.local`: `VITE_GAMEJOLT_GAME_ID`, `VITE_GAMEJOLT_BACKEND_URL` (exact deployed HTTPS Functions region/project origin), `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_FUNCTIONS_REGION`, and `VITE_RACE_TO_10_ENABLED=1`. Never prefix a private key with `VITE_`.

Retain the committed `VITE_GAMEJOLT_GAME_ID=1124209`; set the server's `GAMEJOLT_GAME_ID=1124209` with the matching private key. From this game record, the remaining native fields are its private Game API key, an actual numeric score-table ID (higher total points rank first), and actual numeric trophy IDs for chosen canonical achievements. Canonical rules are in `firebase-functions/src/gameplay/achievements.ts` plus shared `src/progression/achievements/achievementMilestones.ts`; unsupported purchase achievements must remain unmapped. Do not invent native IDs or mark native scores/trophies verified before a hosted run.

Backend secrets: `GAMEJOLT_PRIVATE_KEY` from the actual game dashboard and a stable random `GAMEJOLT_UID_SECRET` of at least 32 bytes. Server environment: `GAMEJOLT_GAME_ID`, `GAMEJOLT_FIREBASE_APP_ID`, and `GAMEJOLT_GAME_ORIGINS` containing exact observed HTTPS iframe origins without wildcards. Optional native award configuration: numeric `GAMEJOLT_SCORE_TABLE_ID`; `GAMEJOLT_TROPHY_MAP_JSON` mapping existing canonical achievement IDs to actual native trophy IDs as strings. Configure Firestore TTL for `gameJoltIdentityRateLimits.expiresAt`.

Deploy the staged Firebase graph, including `exchangeGameJoltIdentity`, `gameJoltNative`, canonical account/gameplay/race callables, rules, and real localized content/rollout configuration. Multiplayer uses the existing provider-separated race pools; production rollout must admit Game Jolt players. An API wrapper or successful local compilation is not hosted verification.

The coordinator must capture the exact browser-package iframe origin before allowing it in CORS; the dashboard origin is not evidence of the game-frame origin. A guest preview can establish that hosting context while sign-in stays disabled. Provision Firebase custom-auth/App Check signing permissions, configure the secrets/environment above, reconcile the staged exports with other deployed providers, and deploy the reviewed backend without removing unrelated functions. Then rebuild a configured candidate and observe identity, native awards and multiplayer on the exact hosted package. No backend or provider writes occur in local packaging.

## Build and release

```sh
pnpm build:gamejolt
pnpm --dir firebase-functions build
pnpm --dir firebase-functions lint
pnpm verify:functions:node22
pnpm release:gamejolt
```

The normal release command requires the real public configuration and a clean `deploy/gamejolt` commit. It creates a hash-bound configured candidate, not a deployment. Without provider configuration, a clean-source preview can be packaged with `node platforms/web/gamejolt/scripts/prepare-gamejolt-release.mjs --guest-preview`; this is explicitly **guest-preview-only**, never a completed online publication candidate. Internal outputs remain `platforms/web/gamejolt/build/`; the coordinator exports final artifacts into the requested central `dist/<target>` layout.

Build checks audit the complete emitted dependency graph and file hashes, 16-locale guest content, target ownership, server-secret exclusion, and absence of foreign SDKs/ads/payments. No tests or browser harnesses were run under the owner's current instructions. Before publication, verify the actual hosted frame, token sign-in, two accounts/devices, save failures, multiplayer, native awards, deletion/retry/recreation and restricted iframe storage/visibility behavior. These remain unverified until a configured provider-hosted run exists.

## Primary sources

Checked 30 November 2026 against the official [Game API documentation repository](https://github.com/gamejolt/doc-game-api), commit `646614c78a5d58bcb6c856a04fa64baf8a684c7d`, including [request construction](https://github.com/gamejolt/doc-game-api/blob/646614c78a5d58bcb6c856a04fa64baf8a684c7d/v1.x/construction.md), [users](https://github.com/gamejolt/doc-game-api/blob/646614c78a5d58bcb6c856a04fa64baf8a684c7d/v1.x/users/index.md), and the corresponding sessions, data-store, scores, trophies, friends and time endpoint files. The documented current endpoint is `v1_2`.

## Separate Stripe follow-up

The owner requested Stripe wherever platform rules permit it. Game Jolt's [distribution agreement, sections 4–5](https://github.com/gamejolt/terms/blob/main/distribution-agreement/global.md) documents Marketplace pricing and Game Jolt's Stripe Connect processing. It does **not** establish permission to insert a developer-owned Stripe Checkout into a hosted game. Its definition of Marketplace contemplates provider-supplied in-game purchase APIs, but the checked public Game API 1.2 inventory has no purchase/receipt endpoints. Therefore external Checkout permission and a native purchase verification API remain unverified; the present target exposes no checkout.

If permission is established, the next unit should use the existing provider-verified Firebase UID/generation for server-created allowlisted Stripe sessions; server-owned price/product IDs; signed webhooks with account-generation/deletion checks; idempotent grant/refund ledgers; and checkout cancellation/retirement recovery. A client redirect or successful payment UI must never grant currency. Real Stripe configuration, legal/account setup and hosted return-flow verification are separate activation work.
