# Discord Activity release

`deploy/discord` owns the native Activity candidate. It reuses the full shared Classic, Daily, profile, coin economy and authoritative Firebase race engine. This is an integrated candidate, not a live Discord listing. No provider account, deployment, hosted browser session or device acceptance has been performed for this branch.

## Build and evidence

- `pnpm build:discord` type-checks and builds `platforms/web/discord/build/dist`, then audits the emitted SDK consumers, dependency graph, file hashes, CSP, provider boundaries and absence of server secrets.
- `pnpm --dir firebase-functions build` compiles and audits the authoritative backend.
- `pnpm release:discord` requires the same clean `deploy/discord` source commit throughout both builds and creates `platforms/web/discord/build/build-discord.zip` plus its SHA-256 manifest. The ZIP is an HTTPS-hosting handoff, not a Discord upload.
- The coordinator owns the additional canonical root `dist/<target>/...` export. Internal runtime/build paths remain stable.
- Build/type/static audits are the validation performed here. Tests, browser harnesses, native dialogs, multi-device races and device acceptance were not run.

## Application configuration

Create the actual Discord application/Activity and Bot, enable the Activity, choose the supported installation contexts and configure its OAuth redirect URI per the [first Activity guide](https://docs.discord.com/developers/activities/building-an-activity). Never put credentials in Vite environment variables.

Browser build inputs: `VITE_DISCORD_APPLICATION_ID`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_MESSAGING_SENDER_ID`. Account Functions use `us-central1`; gameplay/races use `europe-west1`. Do not set alternate Firebase regions without updating the exact mapping contract.

Backend inputs: `DISCORD_APPLICATION_ID`, `DISCORD_FIREBASE_APP_ID`; Secret Manager secrets `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`, `DISCORD_UID_SECRET` (at least 32 bytes). The UID secret is permanent identity material; changing it requires an explicit migration. The browser origin must equal `https://<application-id>.discordsays.com`; a missing or mismatched configuration fails closed.

The OAuth request asks for `identify`, `rpc.activities.write` and `guilds.members.read`. They respectively support immutable account/locale verification, rich presence and invite permission checks. The server validates application, user and scopes before issuing a generation-bound in-memory Firebase session and custom App Check token. A fresh server PKCE challenge binds the authorization code to its pre-deletion epoch. Tokens are not persisted or logged. An interrupted, already-authorized deletion can be resumed using fresh native proof, without recreating the account. Starting a new generation requires the explicit reset action after completed deletion.

Configure these exact [Discord URL mappings](https://docs.discord.com/developers/activities/development-guides/networking):

| Prefix | Target |
| --- | --- |
| `/` | Exact HTTPS Activity asset host |
| `/functions` | `us-central1-<firebase-project-id>.cloudfunctions.net` |
| `/gameplay` | `europe-west1-<firebase-project-id>.cloudfunctions.net` |
| `/firebase-identity` | `identitytoolkit.googleapis.com` |
| `/firebase-token` | `securetoken.googleapis.com` |
| `/firebase-app-check` | `firebaseappcheck.googleapis.com` |

Mappings and an exact-origin guard install before Firebase imports. HTTP streaming carries live race wake-ups; the Activity does not use RTDB/WebSocket/WebRTC transport. The CSP permits only same-origin network and scripts. No generic forwarding proxy exists. Confirm that the native proxy forwards the expected Origin and authorization/App Check headers; do not solve a mismatch with wildcard credential admission.

## API consumers

| Supported API | Actual consumer / boundary |
| --- | --- |
| `ready`, PKCE `authorize`, `authenticate` | Startup and App Check renewal; SDK user must match the server-verified immutable user |
| `/oauth2/token`, `/oauth2/@me`, `/users/@me` | Fixed-host server OAuth exchange and verified application/user/scopes |
| `GET /applications/{app}/activity-instances/{instance}` | Bot-token verification before native sign-in and every live race admission |
| Participant query and updates | Escaped native lobby roster; never a trusted race admission list |
| `userSettingsGetLocale` | Initial game locale; saved user choice has priority |
| Platform behavior, layout, orientation and thermal events | Responsive layout metadata, paused/noninteractive PIP/grid, actual audio suppression and reduced decorative animation under thermal pressure |
| `setConfig`, `setOrientationLockState` | Noninteractive desktop PIP and unlocked mobile orientation |
| `CURRENT_USER_UPDATE` | Retires owner-bound identity, saves, shop and game when the native account changes |
| `setActivity` | Shared gameplay presence transitions; contains no answers or private account data |
| `getChannelPermissions`, `openInviteDialog` | Explicit friend invite action; unavailable in DM contexts or without native invite permission |
| `shareLink` | Explicit native Activity sharing dialog; no automatic messages or referral coin promise |
| `getSkus`, `PriceUtils.formatPrice` | Real native product names/prices for allowlisted server SKU mappings |
| `getEntitlements`, `ENTITLEMENT_CREATE`, `startPurchase` | Discovery/recovery hints and native checkout; only verified server receipts grant value |
| Server SKU/entitlement list/get/consume | Catalog type validation, idempotent fulfillment, post-grant consumption and reversal reconciliation |
| Signed entitlement HTTP webhooks | Ed25519 verification, durable enqueue before acknowledgment, offline reconciliation worker |

The Embedded App SDK is pinned to official version **2.5.0**. The [official SDK reference](https://docs.discord.com/developers/developer-tools/embedded-app-sdk) documents `startPurchase` as web/desktop-only: mobile recovers entitlements but hides checkout. Native unsupported commands degrade without breaking the authoritative game. The reference requires `rpc.activities.write` for rich presence and `guilds.members.read` for channel permissions.

`openShareMomentDialog` is not exposed because the game has no Discord-hosted media upload workflow and the command is desktop-only. Relationship graph access is not requested: it requires Social SDK approval/terms and is unnecessary for the native instance lobby. Voice manipulation, channel messages, user file uploads and Quest enrollment do not have a current game consumer and are not called. Discord has no applicable client cloud-save API: owner/generation-bound Firebase saves store only preferences and recovery projections; canonical rewards and progress remain server owned. There are no external ad SDKs or Stripe checkout in this artifact.

## Multiplayer

Native live joins call `joinDiscordActivityRace`. It verifies current Bot API membership using the server-verified Discord user ID and the instance bound into the signed Firebase claims. An opaque server discovery record selects the canonical private challenge for the instance, locale and category. Client challenge/instance/roster hints cannot select an unrelated live room. The generic `joinLiveRace`, direct invite and public challenge creation paths reject Discord callers. Current shared live admission has no other callable entry.

The shared race engine owns content, both seats, ready/start timing, guesses, hints, skips, results, safety controls and rewards. Recorded race selection remains a separate Discord provider pool with the shared rollout/content rules. Generic rematch/direct-username invitations are omitted from the native adapter; players re-enter the verified Activity lobby for another match. More than two participants use successive two-player challenge rooms; this is not a new multi-player-per-race ruleset.

The canonical `raceConfig/rollout` and valid localized race content must be enabled operationally. Server membership and private discovery exist in source; real multi-account admission/recovery and transport behavior remain unverified until hosted acceptance.

## Native billing and reversals

Discord requires supported paid capabilities to also be purchasable through Premium Apps, at no higher price than elsewhere. It does not categorically prohibit all alternative payment methods. This Activity uses native billing under the owner's native-where-required instruction. Sources: [Developer Policy](https://support-dev.discord.com/hc/en-us/articles/8563934450327-Discord-Developer-Policy), [monetization requirements](https://support-dev.discord.com/hc/en-us/articles/23810643331735-Premium-Apps-Required-Support-for-Monetizing-Apps), [Activity IAP](https://docs.discord.com/developers/monetization/implementing-iap-for-activities).

The present shared shop has six canonical consumable coin packs. Configure approved native **type 3** SKUs in `DISCORD_COIN_SKUS`, a JSON object mapping `com.roobsworld.riddlequest.coinpack1` through `coinpack6` to real Discord SKU IDs. Unknown products, duplicates, wrong applications or wrong SKU types fail closed. No durable/subscription SKU or periodic grant is invented or advertised.

Set `DISCORD_COMMERCE_MODE` to `test` or `production` only with matching provider setup. Test accepts native test-mode entitlement type 4; production rejects it. `DISCORD_COMMERCE_WEBHOOKS_READY=true` additionally requires the signed webhook and worker below to be deployed and verified. Missing flags/configuration keep checkout disabled.

A global hash of application plus entitlement identifies a permanent receipt. Fulfillment checks immutable user/application/SKU, active account generation, deletion guard, validity and mode. The coin transaction commits before consume. Ambiguous consume responses retry the durable receipt without granting again. A recreated account cannot receive pre-generation receipts, including previously unconsumed purchases. Initial accounts may recover genuine out-of-game purchases made before first play.

Recovery uses five-row pages and a shared 30-second provider-call deadline, with each provider request capped at four seconds. A page advances only after completed receipt work; failures retry the page. `before` pagination uses the smallest completed ID and sorts each page descending. Native pending IDs are reconciled first, so old consumed purchases do not hide a just-completed checkout. Actual provider pagination, lost-response and refund behavior still require hosted acceptance. No client-provided receipt is trusted.

Deleted/ended receipts are included in reconciliation. An idempotent reversal reclaims available coins and retains already-spent remainder as provider purchase debt across account deletion. Later native grants first settle that remainder; the native shop displays net receivable coins and an adjustment explanation in every supported locale, and omits packs that would add no balance. Prior gameplay actions/answers are not undone. Merchant setup must verify this product/refund presentation with Discord before activation.

Set `DISCORD_APPLICATION_PUBLIC_KEY` to the real application's Ed25519 public key. Configure `discordCommerceWebhook` in the provider portal for `ENTITLEMENT_CREATE`, `ENTITLEMENT_UPDATE`, `ENTITLEMENT_DELETE`. The endpoint verifies the raw body, application, timestamp and signature, then durably queues only account-bound identifiers before acknowledging. `processDiscordCommerceEvents` performs two bounded account-leased deliveries every five minutes, with retry backoff. Invalid signatures are rejected. The worker processes only two queued jobs per five minutes; deployment monitoring must observe queue depth and oldest pending job age before paid activation. The source now emits the bounded aggregate health record described below, but no live observation is established. Increase throughput deliberately if observed demand exceeds that bound; a completed build does not establish sufficient production capacity. Purchases before any game account exists are recovered on first native sign-in. See [official webhook contracts](https://docs.discord.com/developers/events/webhook-events) and [entitlements](https://docs.discord.com/developers/resources/entitlement).

### Payment queue health

After an enabled worker invocation, including one interrupted by an existing processing error, `queueHealth.ts` emits the structured log message `Discord commerce queue health`. It does not run for disabled commerce. It records only aggregate values; no user, identity, entitlement, event identifier, provider payload or raw error is logged.

Three independent, non-transactional reads return at most 43 document snapshots: up to 21 pending records, up to 21 records matching the worker's existing due-time query, and one oldest indexed pending record. These observations can differ during concurrent writes and are not one atomic snapshot. Query/index billing remains separate from this returned-document bound.

- `pending` counts records with `state == pending`, including future retries. `due` describes the existing worker query (`nextAttemptAt <= observation time`), which has no state filter. Each includes `lowerBound` and `capped`: 0–20 is the observed exact query count; 21 with `capped: true` means at least 21, never the whole backlog.
- `oldestPendingAgeMs` uses the original `createdAt` across the pending queue, independently of the bounded sample and retry time. It is zero for an observed empty pending sample and null when a sampled clock or the oldest returned clock is missing, malformed or future-dated. `invalidCreatedAtInSample` detects only sampled corruption. Firestore ordering excludes missing fields, so the global oldest interpretation depends on schema-valid clocks; missing clocks outside the sample cannot be ruled out by this bounded check.
- `outcomes` reports selected, completed, retired and deferred jobs, plus whether processing was interrupted. Completion/retirement/deferral counters advance only after the existing acknowledgement or retry write succeeds. Fulfillment, retry timing and the two-job limit are unchanged.
- Warning codes identify capped samples, unknown ages and pending receipts aged at least ten minutes (two normal worker intervals). A deferred or interrupted run also logs at warning severity. These are diagnostic thresholds, not a claim about acceptable purchase latency.
- Health reads wait at most three seconds. Read failure, timeout or missing index yields `status: unavailable`, without fabricated queue counts. Logging failure is isolated too; neither replaces a worker failure nor changes successful receipt processing. A deadline bounds waiting, not cancellation of an already issued Firestore read.

The `discordCommerceEvents` composite index on `state ASC, createdAt ASC` is recorded in `firebase-functions/firestore.indexes.json`. Deploy and confirm that index separately before relying on the oldest-record query. This source unit does not deploy it, the worker, or any paid configuration. See [the dated verification receipt](evidence/2026-12-06-commerce-queue-health.md).

## Deployment prerequisites and acceptance

Deploy the new auth/storage/join/commerce/webhook/retention functions and the changed shared gameplay/account/race functions from this branch together. Preserve existing provider configuration. Do not deploy only the frontend or only native exports while leaving the shared namespace/deletion/admission guards stale.

`cleanDiscordEphemeralRecords` deletes bounded batches of expired nonce, quota, room and completed/retired webhook records every ten minutes. Pending payment jobs and permanent identity/receipt guards do not expire. Canonical account deletion also removes owned rooms and queued payment jobs. Deploy and observe both schedulers; enable Firestore TTL on those ephemeral `expiresAt` fields for backlog protection. No TTL configuration or scheduler deployment was performed here.

Before public discovery, verify the exact uploaded hashes in Discord desktop/web and Android: authorize/cancel/retry and account switch, deletion interruption/recreation, no cross-instance joins, two-account race completion/recovery, PIP/grid audio/input, locale/orientation/keyboard resizing, accessibility, native invite/share cancellation, initial/out-of-game purchases, consumed receipts, duplicate/reordered webhook events, provider outages, revocations and deletion during outstanding grants. Confirm all proxy paths and real mobile checkout suppression. Native listing/account URLs, monetization approval, SKUs, portal mappings and hosted acceptance remain absent evidence, not completed releases.
