# Reddit API integration inventory — 29 November 2026

The later [API and Google ads audit](reddit-api-ads-audit-2026-11-30.md) covers
startup navigation, Privacy navigation, retirement signals, request-local settings
reuse and the confirmed Google-ad runtime limitation. Its branch validation is
separate from the submitted version's deployment evidence below.

This is the implementation inventory for the owner-authorized `reddit` branch, created from `web`. It records the pinned SDK contracts and their actual game consumers. Native sharing/navigation, confirmed-victory sharing, direct-launch configuration, server-reconciled product discovery and race invalidation are wired in source. Historical checks are separated below from the current follow-up, whose verification scope is build, type and artifact validation. Deployment evidence is recorded below; private installation and source integration do not establish provider approval or hosted gameplay acceptance.

“All APIs” means the available APIs with a useful consumer in this game. It does not mean adding moderator tools, posting on users' behalf, sending messages, collecting extra data or enabling purchases merely to exercise an SDK method. Firebase, its configuration and provider server modules remain unchanged. Browser requests stay same-origin under `/api/*`; only the Devvit server can call the configured, fixed backend destination.

## Version and evidence

The root client dependencies and `platforms/web/reddit/package.json` pin Devvit packages to **0.15.4**. Installed package metadata identifies git revision `5561afa7939635e1fe86eb2abccf382fb40db1ef`. The [official changelog](https://developers.reddit.com/docs/changelog) lists this stable release on 16 November 2026. The Devvit documentation search connector can return newer development-version references; those do not override the installed declarations.

The export inventory was read from installed `@devvit/web/{client,server}/index.d.ts`, `@devvit/client/index.d.ts` and its effects declarations, and the payments, realtime, media, notifications, Redis, Reddit, scheduler, settings, cache, server and external-endpoint declarations. The separate analytics 0.15.4 declarations and implementation were inspected in the official npm package archive without installing it. Type aliases, interfaces, protocol enums and constructor exports describe contracts; they are not independent gameplay integrations.

Source inspected:

- `platforms/web/reddit/src/RedditPlatformEntry.tsx`, `inline.ts` and `RedditPlatformBootstrap.ts`: launch, login, lifecycle and purchases.
- `platforms/web/reddit/src/RedditHostServices.ts`: same-origin account, saves and gameplay operations.
- `platforms/web/reddit/src/server/index.ts`: trusted identity, canonical posts, backend gateway and payment recovery/fulfillment.
- `platforms/web/reddit/src/server/redditProducts.ts` and `platforms/web/reddit/src/shared/redditProductListing.ts`: native catalog reconciliation and the bounded browser projection.
- `src/progression/components/rewards/VictoryModalContent.tsx`: explicit sharing after a confirmed, acknowledged victory.
- `platforms/web/reddit/devvit.json` and package manifests: permissions, entry points, products and package versions.

Status terms: **wired baseline** means a source consumer was observed; **planned** means a useful integration is being implemented or remains to be implemented; **provider-gated** means the SDK exists but access or approval is not established; **no game consumer** means deliberately unused; **unsupported** means no documented publisher-game capability was found in this stable SDK.

## Complete client runtime export inventory

`@devvit/web/client` re-exports `@devvit/client`, `@devvit/payments/client` and `@devvit/realtime/client`. The table covers their public runtime entry points, including deprecated entries.

| Export | Stable contract and useful consumer | Baseline / next action |
| --- | --- | --- |
| `context` | Read-only client context: available Reddit identifiers, client metadata and post information. Logged-out identity can be absent. Never trust a browser-supplied user identifier as server authority. | **Wired:** current-post scope for share handoff and validated community navigation; authenticated account identity still comes from server context. |
| `getAdPayload()` | Returns promoted-post rendering attribution, or `undefined` outside an ad. It does not request, display or reward a publisher ad. | **No game consumer:** do not mistake attribution for monetization. |
| `showLoginPrompt()` | Opens Reddit login; successful login can reload the webview. | **Wired baseline:** explicit login button and isolated guest preferences. |
| `navigateTo(urlOrThing)` | Native navigation to a URL or a thing with URL/permalink. | **Wired:** fixed Terms/Privacy URLs and current community URL after save flush; controls also remain available during expanded startup/loading errors. No arbitrary destination input. |
| `navigateToPost(postId, options?)` | Navigate to a Reddit `t3_` post; options can request expanded presentation and entry data/title. | **No game consumer:** returning uses `exitExpandedMode`; a collapsed or retired expanded view cannot issue delayed navigation. |
| `canRunAsUser(event)` | Experimental capability check using a trusted event and granted user-action scopes. It does not itself post, comment or subscribe. | **No game consumer until a separate, explicit user action is designed.** Do not request scopes just for this check. |
| `showShareSheet({data?, title?, text?, post?})` | Reddit-native sharing; host may use a native sheet or clipboard. `data` is limited to 1,024 characters. | **Wired:** profile/live-lobby controls and an explicit Share button after an acknowledged correct victory. Result sharing uses the confirmed outcome's mode and attempt count; no answer, board, guesses or session token enters the share text. Labels are neutral and no referral coins are promised. SDK resolution proves dispatch only, not delivery. |
| `getShareData()` | Returns optional share-entry data. It is untrusted input, not an identity, reward receipt or proof of membership. | **Wired:** strict versioned game/live-race data, existing live challenge schema, post-scoped 15-minute handoff, and explicit Accept before any invitation preview or join. |
| `showForm(formDefinition)` | Takes a **Form directly** in installed 0.15.4; returns `{action: "SUBMITTED", values}` or `{action: "CANCELED"}`. Invalid fields can throw. | **No additional game consumer:** existing game dialogs handle username and safety input. No duplicate form is added. Current online examples showing `{form, data}` and a values-or-null result differ from this pinned implementation; use its installed signature. |
| `showToast(textOrToast)` | Native short feedback. | **Wired:** translated failure feedback for native sharing/navigation; no success toast implying recipient acceptance. |
| `getWebViewMode()` | Experimental `'inline'` or `'expanded'` host mode. | **Wired baseline:** entry and lifecycle behavior. |
| `requestExpandedMode(event, entry, options?)` | Must run synchronously from a trusted mouse/tap event; may reload when changing entries. | **Wired baseline:** inline Play and recovery controls. |
| `exitExpandedMode(event)` | Trusted mouse/tap event; throws if already inline. | **Wired:** explicit return-to-post control; preserve the original trusted click, await saves, recheck owner lifetime and host mode, retain game on failure. |
| `addWebViewModeListener`, `removeWebViewModeListener` | Deprecated mode listeners. Installed declarations recommend focus handling for return to inline. | **No new consumer:** existing focus/visibility handling is preferable. |
| `purchase(skuOrSkus, metadata?)` | Returns `OrderResultEvent`; `OrderResultStatus` is also exported. A client result is not authority to mint coins or fulfill an order. | **Wired, provider-gated:** explicit checkout refreshes the server-reconciled native catalog before opening purchase; server recovery and idempotent authoritative fulfillment remain required. |
| `connectRealtime({channel, onMessage, onConnect?, onDisconnect?})` | Returns a `Connection` **synchronously**. Receive-only browser subscription; server publishes. | **Wired:** root-owned race invalidation observer; authoritative state fetch/poll remains the source of game state. |
| `disconnectRealtime(channel)` | Synchronous channel cleanup. | **Wired:** observer cleanup and visibility ownership; no private payloads on public channels. |
| `isRealtimeConnected(channel)` | Synchronous connection-state query. | **Wired:** observer status/reconnect support alongside polling fallback. |
| `Connection` | Returned connection object; its `disconnect(): Promise<void>` is deprecated. | **No direct construction:** use `disconnectRealtime`. |

`effects/experiments.d.ts` exports no runtime members. Forms and PostData types are also re-exported. There is **no standalone clipboard, camera, microphone, device push, banner, rewarded-video or interstitial-ad method** in this client barrel. Native sharing covers the documented share/copy flow; ordinary browser APIs are not evidence of a Reddit SDK feature. See [client capabilities](https://developers.reddit.com/docs/capabilities/client/overview), [logged-out users and sharing](https://developers.reddit.com/docs/guides/logged-out-users), and [view modes and entry points](https://developers.reddit.com/docs/capabilities/server/launch_screen_and_entry_points/view_modes_entry_points).

## Complete server package surface

`@devvit/web/server` re-exports the eleven packages below. The table inventories each package rather than presenting every moderation operation as a game requirement.

| Package / runtime surface | Relevant behavior | Baseline / classification |
| --- | --- | --- |
| `@devvit/server`: `context`, `createServer`, `getServerPort`; context cache/set/run helpers | Trusted request-scoped Reddit identity and HTTP server entry. Context helpers support framework execution, not additional user features. | **Wired baseline:** server, port and trusted context. **No game consumer** for manually overriding context. |
| `@devvit/reddit`: `reddit`, `RedditClient`, `EntrypointHeight`, rich-text helpers | Reddit users, posts, comments, community metadata and moderation model APIs. See family inventory below. | **Wired baseline:** current user, canonical post lookup/creation. Other game-relevant actions are explicit and permission-bound. |
| `@devvit/redis`: `redis`, `redisCompressed`, implementation classes, `RedisKeyScope` | Strings, hashes, sorted sets, bitfields, expiry and transactions; useful for installation coordination and disposable cache. | **Wired baseline:** canonical post coordination. **No replacement** of Firebase accounts/economy. The installed type also exposes `redis.global`; availability and scope are not established here and it is unused. |
| `@devvit/settings`: `settings.get`, `settings.getAll` | Server configuration, secrets and capability/environment flags. Conversion/default helpers exist in implementation declarations but are not exported as additional services by the package barrel. | **Wired:** one lazy request-local `getAll` snapshot supplies gateway secret and environment reads; no cross-request secret cache. |
| `@devvit/payments/server`: `payments.getProducts`, `getOrders`, `acknowledgeOrderDelivery` | Product discovery, paginated order recovery, delivery acknowledgment. | **Wired, provider-gated:** protected product discovery reconciles native environment, consumable type, Gold currency, known unique SKUs and fixed prices before returning bounded display fields. Order recovery/fulfillment acknowledges only after authoritative fulfillment. Payments remain disabled in the manifest. |
| `@devvit/realtime/server`: `realtime.send(channel, message)` | Publish JSON to subscribed clients. | **Wired:** throttled generic versioned invalidations after authorized mutations, including acknowledged live-join retirement; superseded cleanup does not signal. No IDs, scores, guesses, identities or grant secrets. |
| `@devvit/media`: `media.upload` | Upload media to Reddit hosting for post/share images. | **No current game consumer:** add only for an actual share-preview image flow with media permission. No arbitrary browser external upload. |
| `@devvit/cache`: `cache(fn, options)` | Cache JSON results with defined lifetime. | **No current game consumer:** useful only for an identified safe read path; never cache credentials or replace authoritative writes. |
| `@devvit/scheduler`: `scheduler.runJob`, `cancelJob`, `listJobs`; `ScheduledActionManager` | Delayed/cron server jobs. | **No current game consumer:** do not create a second notification scheduler or grant path. |
| `@devvit/notifications`: `notifications` | Opt-in and delivery, plus game badge operations; detailed below. | **Provider-gated:** no activation or sending established. |
| `@devvit/external-endpoints/server`: `externalEndpoints.getCallbackUrl`, `getExternalUrl` | External callback/endpoint addresses. | **No current game consumer / provider-gated:** not needed for the existing same-origin gateway; do not expose a new ingress without a defined authenticated contract. |

The stable Redis methods include `get/getBuffer/set/exists/del/type/rename`, range/string/increment/multi-key operations, expiry, sorted-set methods (`zAdd`, `zCard`, `zScore`, `zRank`, `zIncrBy`, `zRange`, removals and `zScan`), hash methods (`hSet`, `hSetNX`, reads, removals, scans and counters), `bitfield`, and optimistic transaction/watch operations. Calling every storage primitive would add no player feature. The [Redis guide](https://developers.reddit.com/docs/capabilities/server/redis) describes installation-scoped application storage; preservation of the existing authoritative backend is an owner requirement independently of additional SDK storage surfaces.

### Reddit API families and scope

| API family | Relevant stable methods / models | Game decision |
| --- | --- | --- |
| Identity and community | `getCurrentUser`, `getCurrentUsername`, `getUserById`, `getUserByUsername`, `getSnoovatarUrl`, `getAppUser`; current/by-id/by-name subreddit/info/styles and rules | Current user is **wired**. Optional presentation needs only bounded metadata. No profile scraping or new OAuth credentials. |
| Game posts and data | `getPostById`, `submitCustomPost`, `getPostData`, `setPostData`, `mergePostData`, `getPostStyles`, `setPostStyles`; `Post` methods | Canonical post lookup/create is **wired**. Public game-entry/config metadata can use post data when it has a consumer; never use it for private saves or paid balances. |
| Share/navigation | `createShareUrl`, `crosspost`, post URLs/permalinks | Native share sheet is the wired ordinary sharing path. Crossposting requires a distinct user intent and permission; not automatic after a win. |
| User-authored community actions | `submitPost`, `submitCustomPost`, `submitComment`, `subscribeToCurrentSubreddit`, `unsubscribeFromCurrentSubreddit` | **No current game consumer:** explicit consent and appropriate as-user scope/review required. Never gate or reward gameplay on a post/comment/subscription. |
| Content discovery | Comment lookup/listings; hot/new/top/best/rising/controversial posts, search, duplicates, user content and overview listings | **No game consumer:** this game uses its own riddle corpus and canonical post, not Reddit content ingestion. |
| Community leaderboard/karma | `getSubredditLeaderboard`, `getUserKarmaFromCurrentSubreddit` | **No game consumer:** these are community metrics, not a writable game-score leaderboard. Existing game leaderboards remain authoritative backend operations. |
| Moderation and safety | approve/remove/filter/report, queues/reports/spam/edited/unmoderated listings, bans/mutes/approved users, moderators, mod logs/notes/mail, removal reasons | **No general game consumer.** Existing game-player report/block operations remain in the game backend. A Reddit-content report needs its own concrete Reddit post/comment target and intentional action. |
| Community administration | Flair templates and assignments, widgets, rules, wiki pages/revisions/settings/contributors | **No game consumer:** do not request moderator access or change a community to satisfy an API checklist. |
| Messaging and other account services | Private messages, subreddit messages, message listings/read state; Vault lookup; subscribed-community listings | **No game consumer:** no unsolicited messages, wallet integration or private-data gathering. |

The [Reddit API guide](https://developers.reddit.com/docs/capabilities/server/reddit-api) describes authenticated server access and unavailable private account data. [User actions](https://developers.reddit.com/docs/capabilities/server/userActions) require distinct, intentional interactions and approved scopes; vote manipulation and follow/friend actions are not game integration options. Model methods and rich-text construction helpers belong to these same families, not a separate obligation to call each export.

In the pinned client, `canRunAsUser` returns `true` when an older host omits its permission state. Its return value therefore cannot replace server authorization or establish app approval. Current sharing and community navigation do not need as-user scopes. Native [forms](https://developers.reddit.com/docs/capabilities/client/forms) are available when a concrete input flow needs them; the existing dialogs remain the current consumers of those inputs.

## Game capabilities, constraints and remaining gates

| Capability | Existing implementation / required work | External condition |
| --- | --- | --- |
| Identity and guest play | **Wired:** Reddit server context binds authenticated identity; local guests have isolated classic play and preferences. Guest balances, purchases and snapshots never become an authenticated economy. | Host login/session behavior still needs exact-version playtest evidence. |
| Saves, account deletion and economy | **Wired:** same-origin routes call the signed fixed backend gateway. Browser identity does not authorize another account; grants remain server-authoritative. | Approved fetch domain and deployed gateway compatibility must be verified; local build success does not prove either. |
| Leaderboards, daily play, races and safety | **Wired:** feature-gated game operations through the authoritative backend. There is no separate generic Reddit game tournament/matchmaking API established here. | Server capabilities and live multi-user acceptance remain distinct gates. |
| Realtime | **Wired:** disposable server-published race updates plus authoritative fetch fallback. Clients can subscribe to channel names, so channel secrecy is not an access-control boundary. | Realtime permission; reconnect, cleanup, stale message and unavailable-host behavior must be checked. |
| Payments | **Wired, gated:** product discovery through protected same-origin `POST /api/commerce/products`, with signed-in post context and configured environment. Listing and checkout each fetch fresh native availability; no session catalog cache is retained. Backend grant rules and coin amounts are unchanged, and browser results never grant coins. | Payments remain disabled in the manifest. Reddit monetization eligibility, products/review and server capability are required; sandbox is not public sales approval. |
| Push notifications | Stable server methods: `isOptedIn`, `optInCurrentUser`, `optOutCurrentUser`, `listOptedInUsers`, `listOptedInUsersIterator`, `enqueue`. | **Provider-gated beta:** approval not established. Existing notification manager remains owner of content, scheduling and sends; no independent game scheduler or push-response reward. |
| Game badges | Stable server methods: `requestShowGameBadge`, `dismissGameBadge`, `getGameBadgeStatus`. | **Provider-gated / no current consumer:** exposed methods do not prove app eligibility. |
| Analytics | Devvit Journeys uses separate `@devvit/analytics` client/server imports, the `journeys` permission and reviewed journey maps; it is not installed or re-exported by the inspected `@devvit/web` barrels. Client methods are `appReady`, `startJourney`, `progress`, `interaction`, `endJourney` and ID/session helpers. Server methods are `appReady`, `startJourney`, `journeyProgress`, `journeyInteraction` and `endJourney`. | **Provider-gated / not wired:** require intentional events, approved map and provider allowlisting, with no personal data. `telemetry.ready` is not the pinned API. Do not add external browser analytics. |
| Publisher ads | No rewarded, interstitial or banner-serving SDK method or placement workflow was found in the current official game docs or stable exports. `getAdPayload` is promoted-post attribution only. | **Unsupported in this documented integration:** do not carry Facebook ads into Reddit or create mock ad rewards. Reddit Gold and eligible Developer Funds are documented monetization routes. |
| Viewport, media and lifecycle | **Wired:** inline/expanded entry plus the reserved `_direct_launch` alias to `game.html`, responsive UI, document visibility and focus handling. The package validator requires that expanded alias. Native exit follows a save flush; pagehide/pageshow and retired callback guards are also wired. Audio starts only with a gesture and pauses/mutes while hidden. Server media upload is optional. | Direct launch from Reddit discovery surfaces and cross-device lifecycle still need host evidence; configuration is not mobile acceptance. |

Sources for these contracts: [realtime](https://developers.reddit.com/docs/capabilities/realtime/overview), [payments](https://developers.reddit.com/docs/earn-money/payments/payments_overview), [payment integration](https://developers.reddit.com/docs/earn-money/payments/payments_add), [notification beta](https://developers.reddit.com/docs/capabilities/notifications/notifications-overview), [notification methods](https://developers.reddit.com/docs/capabilities/notifications/adding-streaks), [Devvit Journeys](https://developers.reddit.com/docs/capabilities/analytics/devvit-journeys), and [game monetization overview](https://developers.reddit.com/docs/introduction/intro-games).

The [version 0.15 direct-launch guide](https://developers.reddit.com/docs/versioned_docs/version-0.15/capabilities/server/launch_screen_and_entry_points/direct-launch-games) documents `_direct_launch`, permits it to reuse another entry's screen, and recommends CLI 0.15.3 or newer. This app retains its ordinary inline splash and uses the existing expanded game for direct launch.

Journeys responses include a receipt; a resolved SDK call does not prove event ingestion. The pinned status union includes `JOURNEY_RECEIPT_VALID`, denied-not-allowlisted, disabled, playtest, rate-limited and duplicate outcomes, invalid input and unspecified results. In 0.15.4, `progress()` can start a journey while `interaction()` uses an active or pending journey without starting one. The published `createTelemetryRouter()` returns an Express router; it cannot be mounted directly into this app's Hono server. Any future integration needs a matching Hono route adapter and the existing protected same-origin transport. `createTelemetryClient` supports an injected Fetch function. See [Journey receipts](https://developers.reddit.com/docs/capabilities/analytics/journeys-receipts); package declarations remain authoritative for pinned method names and behavior.

Push opt-in and delivery remain subject to the [notification beta and copy review](https://developers.reddit.com/docs/capabilities/notifications/pn-best-practices). The installed config schema has no `permissions.notifications` field; adding that invented field would not grant access. No notification manager is introduced in the game. Runtime [media uploads](https://developers.reddit.com/docs/capabilities/server/media-uploads) require `media` permission and a real image consumer; the native share sheet has no image argument. Bundled static art needs no upload, and unused media/badge methods remain unused.

## Implementation and acceptance checklist

1. Verify the wired native controls against the built artifact: neutral sharing, bounded share data, explicit incoming invitation acceptance, failure feedback, community/Terms navigation and save-before-exit. Return-to-post/community labels are translated in all 16 locales. No gratuitous form or new user-action scope is introduced.
2. Verify wired race realtime notifications with cleanup, reconnect/fetch fallback, strictly non-sensitive payloads and authoritative backend validation. Firebase is unchanged.
3. Preserve trusted identity, guest isolation, purchase recovery and authoritative grants. The wired catalog rejects unknown or duplicate SKUs, environment/currency/type mismatches and price drift; it bounds display fields and revalidates them in the browser before use. Checkout captures its initiating view owner and checks that owner, visibility and expanded mode after asynchronous work, preventing a retired view from opening a delayed purchase. Keep paid UI hidden unless both provider and server capability permit it.
4. Keep unsupported ads absent. Leave gated push, analytics and external endpoints inactive until app-specific permission, a useful consumer and the required ownership contracts exist.
5. Build the Reddit target, run its type/package validation and inspect the exact artifact: no Facebook/Jest platform SDK, Firebase browser SDK, external browser requests or other provider modules. This follow-up does not run tests or browser harnesses; the repository requires an explicit request for those. Record any new validation results separately from the historical baseline below.
6. Before upload/publication, verify app ownership, allowed external hostname, permissions, products, content/privacy declarations and exact-version host behavior. Do not infer approval from installed types or previous historical playtests.

Configuration and review references: [Devvit Web configuration](https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_configuration), [Web architecture and limits](https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_overview), [HTTP fetch policy](https://developers.reddit.com/docs/capabilities/http-fetch), [custom posts and preview media](https://developers.reddit.com/docs/capabilities/creating_custom_post), and [Developer Platform rules](https://developers.reddit.com/docs/devvit_rules).

## Current follow-up validation and deployment

On **30 November**, the follow-up source `f83d52a8acb0e36f3f4d6ec2c31106a585e3cf7e`
was submitted as **0.0.3** for Public review and installed in both existing
communities. Exact server and all 430 hosted client files passed verification in
each community. Actual visibility remains Private / In Review; backend permission
and gameplay acceptance remain outstanding. See the
[0.0.3 release evidence](evidence/reddit-public-review-0.0.3-2026-11-30.md).
The following 0.0.2 results are the earlier deployment baseline.

The clean-source build at `bdbbff23697276c3188ea1944543c27c579ab110` passed type,
platform-boundary, locale, license, client-artifact and package checks. It produced
430 client files / 3.98 MB with 0.66 MB initial resources, and a 431-file / 7.68 MiB
Devvit package. No test suite or browser harness ran for this follow-up.

Stable version **0.0.2** was submitted for public-listing review. The owner
dashboard at **14:43 UTC** showed **In Review**, requested visibility **Public**
and actual visibility **Private**. The official CLI upgraded the private test
installation, and its canonical post displayed the version-0.0.2 frame at
**14:45:04.406 UTC**. At **14:45:38.859 UTC**, exact verification confirmed the
active installation, remote server and all 430 hosted client files against the
retained candidate. The app-media signatures also match. This establishes byte
identity, not public approval or gameplay acceptance.

The backend-domain request remained **PENDING** at **14:41:26.682 UTC**. The last
observed `domain-not-allowed` startup failure belongs to private `0.0.1.30`;
no new successful gameplay, live victory sharing, product checkout or mobile
Direct Launch acceptance is claimed. See the
[public-review submission evidence](evidence/reddit-public-review-0.0.2-2026-11-29.md)
for the hashes, observations and remaining acceptance gates.

## Historical verification of the earlier native-integration baseline

The results in this section were recorded before the current direct-launch, victory-share and native-catalog follow-up. They are historical results, not new tests of those changes or evidence that the current hosted game passes. This follow-up's validation scope is build, type and artifact checks only; no new test-suite or browser-harness result is claimed here.

For that earlier baseline, the native action/share-entry, bootstrap, protected-transport/redirect and bridge-message suites passed **100 tests across five suites**. Root TypeScript checking and the 16-locale/23-namespace audit passed. Native checks cover malformed/oversized or cross-post entry data, stale callbacks, duplicate share admission, failed-save exit/login refusal, collapse-during-flush retirement and allowed navigation destinations. Confirmed account deletion retires native controls; a failed deletion request does not newly disable them. Transport tests execute the actual gateway with its development constant only for owned loopback fixtures, reject plaintext success bodies and verify deadline abort without retry; production source protections remain unchanged.

That baseline changed the shared browser-message bridge to ignore foreign SDK namespaces while retaining origin/source checks and strict validation of claimed `host:` messages. Invalid game messages show localized generic copy while original diagnostics remain in error reporting. Six focused cases cover foreign traffic, trusted source constraints, malformed host claims, the strict local channel and retired callbacks.

The earlier browser harness served its production artifact over ephemeral HTTPS, decodes actual protected requests and protects fixture responses. Its final exact-artifact browser test passed **1/1 in 23.05 seconds**, with no CSS injection or runtime substitution. It covers native share dispatch and neutral copy, native navigation/exit effects, incoming Accept/Cancel, guest login, checkout/recovery, 16 interface languages including the exact translated native-header label, RTL, multiplayer recovery/rematches/safety, tournament flows and draft-save recovery. The immediate-feedback probe measured 8.1 ms in this controlled run; it is not a production performance guarantee.

Historical visual inspection of the 390-pixel safety and 1,280-pixel rematch screenshots confirmed localized Arabic host controls, usable game close controls below the host header and no raw-schema error overlay. The earlier overlay/header defects were fixed and explicit browser assertions now guard against them. These are injected-host checks, not live Reddit sharing/delivery or physical-device acceptance.

| Earlier verification scope | Historical result |
| --- | --- |
| Native actions, share entry, bootstrap, protected transport/redirects and bridge namespaces | 100/100 across five focused suites; all pass. |
| Realtime observer lifecycle/reference counting and server invalidation/throttle/deadline | Coordinating agent verified 7/7: three client and four server cases. |
| Payment authority checks | Separate worker verified 3/3; not included in the focused total above. |
| Release/package integration checks | Separate worker verified 26/26. |
| Retained artifact check | Coordinating agent verified the final source-sensitive check 1/1 in 6.98 seconds, complementing eleven earlier passed checks. |
| Type checking and locales | Root/client/server types and 16 locales × 23 namespaces pass. |
| Final browser artifact | 430 files; 3.97 MB total; 0.65 MB initial resources; isolation/same-origin audit passes. |
| Staged Devvit package | 431 files; 7.66 MiB; inline/expanded entries and CJS server validate. |
| Backend preservation | Coordinating agent verified 104 protected provider files match the web base; Firebase/configuration diffs are empty. |

Historical local evidence logs (SHA-256):

- `/tmp/rq-reddit-native-tests-2026-11-29.log`: `8c2f40d0d3cf858c561883662a97b48acc15224910e7f93471a7c39383026d38`.
- `/tmp/rq-reddit-native-browser-2026-11-29.log`: `8c2606c9dbe45152ac63f7891a6c7e00fc32eb4b53c655c7ee2b3dadac8a9cac`.
- `/tmp/rq-reddit-build-2026-11-29.log`: `1656340d65749063e1005f1e0509b2e30e41afed956ab897b185c85f5028ea87`.

The earlier inspected screenshots are `/tmp/live-race-safety-reddit-390.png` and `/tmp/live-race-rematch-reddit.png`. The separate [gateway routing evidence](evidence/reddit-gateway-routing-2026-11-29.md) establishes unsigned-request rejection without redirects, not Reddit fetch approval or authenticated live gameplay.

Implementation remains deliberately absent for automatic referral token binding, publisher ads, unapproved push/analytics, moderator actions and gratuitous forms. The existing referral authority is preserved; sharing a game or accepting a race invitation does not imply a referral reward. Update this inventory only from actual callers and verification evidence, never from an export's existence.
