# Reddit Games operations

As of 16 October 2026, the hourly Reddit profile-retention schedule is removed. Social reads still suppress logically expired profiles, and the bounded operator retention command remains available. Untouched expired records are not guaranteed automatic physical deletion. Analytics does not perform this deletion.

For first-time app/community provisioning, secrets, a non-promotable private
playtest, and the sandbox Firebase deployment, run the resumable guarded wizard:

```bash
./platforms/web/reddit/scripts/setup-reddit-games.sh
```

It requires confirmation before external mutations and never writes either Reddit
Firebase secret to an environment file or repository. Historical wizard steps do not replace the current immutable candidate transport below; this checkout preserves the existing Firebase backend and configuration.

Last updated: 2026-12-04

## Release state

### Backend-domain exception denied

The [4 December provider recheck](deployment-recheck-2026-12-04.md) confirms
`roobsworld.com` is **DENIED**, updated by Reddit on 30 November at
22:02:26.035 UTC. This is the normalized request for configured
`www.roobsworld.com`, and supersedes the pending-domain observations below.
Stable `0.0.3` remains private. The refreshed owner console around 10:34 UTC on
4 December shows **Changes requested**, with **Private / Rejected** in version
history and **Not Ready For Review** feedback dated 1 December. Developer
Settings now also shows **Rejected**, agreeing with the official API after
the previously open page was reloaded.

Address the owner-console readiness feedback and resolve whether Reddit will
permit the documented shared-backend exception before another release attempt.
Preserve Firebase authority and the configured network boundary. An unchanged
upload cannot resolve denied permission. No further version or duplicate review
request was submitted during this recheck.

### Public review versus live acceptance

The pinned Devvit 0.15.4 `publish --public` command uploads a new stable version
as PRIVATE and submits a PUBLIC app-review request. This game's CUSTOM_POST
capability means the CLI then awaits Reddit review; the command is not proof of
immediate public visibility. Pending fetch permission is not a CLI prerequisite
for requesting review, although Reddit's backend may reject a submission.

Use the separate guarded review command only for an explicitly authorized
public-listing request with the current limitation disclosed in the uploaded
README:

```bash
pnpm release:reddit
node platforms/web/reddit/scripts/release/reddit-transport.mjs submit-review <unused-stable-version> <candidate-sha256>
```

It retains immutable artifact/source staging, owner/policy checks, disabled
payments, exact custom-post capability inspection and the single-attempt
journal. It records missing hosted acceptance without inventing fixtures. The
existing `publish` action still requires full public acceptance. Verify the
provider's actual review request and exact uploaded bytes before reporting a
submitted candidate. Only Reddit approval and verified visibility establish
public release; working authenticated gameplay remains a separate requirement.

### Stable candidate submitted for public review

Stable `0.0.3` was submitted through the guarded `submit-review` command on
30 November. The authenticated owner dashboard shows **In Review**, requested
visibility **Public**, and actual visibility **Private**. The official CLI
upgraded both owned installations, `r/riddle_quest_dev` and `r/RiddleQuestGame`.
Their canonical post frames now use the `jkd778-0-0-3` and `jkcqr9-0-0-3`
versioned origins respectively. The dashboard lists three installations; only
these two were upgraded by this release.

The candidate was built from clean source
`f83d52a8acb0e36f3f4d6ec2c31106a585e3cf7e`, archive SHA-256
`09471f8fc334c154a44ece17f39f8fb34514f049b59b2e82223150144ee92c34`
(3,293,168 bytes; 440 ZIP entries). Exact verification for `r/riddle_quest_dev`
passed at **00:19:53.860 UTC**, matching its active installation, server and all
430 hosted client files. Exact verification for `r/RiddleQuestGame` passed at
**00:20:46.348 UTC**, matching the server, all 430 hosted client files and their
app-media signatures.
Byte acceptance does not establish gameplay or public approval. See the
[0.0.3 public-review evidence](evidence/reddit-public-review-0.0.3-2026-11-30.md).

The normalized `roobsworld.com` request remained **PENDING** at
**00:20:47.587 UTC** for configured `www.roobsworld.com`. An ordinary expanded
launch in `r/RiddleQuestGame` displayed **Could not connect**. Return to post and
the About/Legal menu with Privacy were visible; Return to post worked. Successful
signed-in gameplay, Privacy navigation, auth/realtime contracts and remaining
role/device acceptance are not established. Payments, notifications and Google
ads remain disabled. Physical iOS acceptance is unavailable.

Version `0.0.3` adds startup-state native navigation, fixed Privacy navigation,
live-join retirement invalidation and request-local settings reuse. It retains
confirmed-win sharing, the expanded game's `_direct_launch` alias and protected
native product discovery. Build and type/package checks passed: 431 regular
package files / 7.68 MiB, with 430 client files / 3.98 MB and 0.66 MB initial
resources. The reviewed source export contains 1,633 regular files and its
credential-pattern scan found no matches. No test suite, browser harness or new
physical-device check ran. No Firebase authority or backend changes were made.

Earlier version `0.0.2` was submitted and exactly verified on November 29; see
its [review evidence](evidence/reddit-public-review-0.0.2-2026-11-29.md) and
[community upgrade evidence](evidence/reddit-community-upgrade-0.0.2-2026-11-29.md).
The version-30 `domain-not-allowed` server diagnosis remains historical and is
not a fresh version-0.0.3 server diagnosis.

The [earlier hosted startup diagnosis](evidence/reddit-startup-diagnosis-2026-11-29.md)
records version 29 retries, configuration checks and bounded failure diagnostics.
The [domain review readiness check](evidence/reddit-domain-review-2026-11-29.md)
confirms Devvit's intentional `www` normalization, the submitted exception
details and current policy-page availability. Release account reports now match
the provider's normalized request while retaining the configured hostname.

The game Terms are now published at https://roobsworld.com/riddle-quest/terms.
The Reddit app details contain that Terms URL and the general website Privacy
Policy URL. Both public pages now include Reddit game coverage and return HTTP
200; publication does not establish Reddit approval. Current local Gold
checkout coverage is recorded in [the currency verification](evidence/reddit-gold-2026-09-19.md).

For an authorized private upload, prepare an immutable candidate and pass both its hash and an unused numeric prerelease version:

```bash
pnpm --filter @riddle-quest/reddit-app playtest:upload <major.minor.patch.prerelease> <candidate-sha256>
```

Historical bootstrap behavior (September 2026): Devvit 0.14.1 computes `upload --bump prerelease` from the latest stable version,
ignoring existing prereleases, which caused a duplicate-version failure on
2026-09-17. The wrapper validates the package and requires an explicit prerelease;
it never retries an uncertain upload. Inspect that exact version with
`devvit view riddle-quest@<version>` before deciding whether to retry. Upload does
not update an existing installation: use `devvit install <test-subreddit>
riddle-quest@<version>` to install the confirmed private version.

The private uploader now holds `platforms/web/reddit/build/.reddit-release-receipts/playtest.lock` through
validation and transmission. It persists an immutable attempt before invoking
Devvit and retains the CLI outcome separately. An uncertain or interrupted attempt
blocks every later version, and an attempted version is never reused. A failed
local package check creates no attempt. These records are private bootstrap
evidence, not an immutable production candidate or proof of installed bytes.

After inspecting the exact provider version, record its authoritative outcome
without uploading anything:

```bash
pnpm --filter @riddle-quest/reddit-app playtest:resolve <version> accepted --confirm-version <version>
```

Use `confirmed-absent` only when Reddit definitively confirms no such version was
created; a timeout, authentication failure or unavailable dashboard does not prove
absence. Resolution appends a separate immutable record and preserves the original
attempt and uncertain outcome. Choose a new unused version for the next upload.
If an interrupted process leaves the lock behind, inspect its recorded PID and
confirm the owning process is terminal before removing only `playtest.lock`.
The retained attempt still requires outcome resolution. Do not delete journal
records to bypass the barrier; malformed or orphaned evidence needs investigation.
See [private upload recovery evidence](evidence/reddit-playtest-recovery-2026-10-01.md).

## Canonical game-post creation

Install, upgrade and moderator requests share the installation-local Redis key
`riddle-quest:canonical-post:v1`. Existing `t3_` references remain compatible. New
creation atomically claims that key with `creation-pending:v1` using the real
Devvit SDK's `set(..., {nx: true})`, then replaces the marker with Reddit's returned
post ID after a successful submission. There is no process-local lock or expiry
that could authorize a duplicate submission after a timeout.

An overlapping request may fail temporarily while the winner is working; retrying
after successful completion reuses the retained post. A pending or corrupt record,
an unavailable retained post, or an ambiguous provider/Redis response does not
authorize replacement. Inspect the exact installation and Reddit post outcome.
For an uncertain submission, recover the confirmed existing `t3_` reference through
a reviewed installation-scoped maintenance action. Clear a pending marker only
after Reddit positively confirms no post was created and every original execution
is terminal. An unavailable dashboard or a timeout does not prove absence. This
repository exposes no automatic reset or public recovery endpoint; provider
inspection and any maintenance action remain operator work. Never roll back to
the old implementation while a pending marker exists: it deletes non-`t3_` values
and can submit another post.

The [canonical post test](evidence/reddit-canonical-post-2026-10-01.md) records the
three-submission reproduction and local concurrency/failure checks. Hosted
install/upgrade/moderator acceptance remains required before review.

## Trust and network boundary

The webview contains only the Reddit adapter and calls same-origin `/api/*` routes.
It must not contain the Firebase browser SDK, JestSDK, FBInstant, private credentials,
or external browser endpoints. The request-scoped Devvit server obtains trusted
`userId`, post, subreddit, and app context, then signs one-operation assertions to
`www.roobsworld.com/api/reddit-gateway/*`. That exact hostname is the only
external domain in `devvit.json`; Reddit approval of it is required before release.

The [2 October gateway transport check](evidence/reddit-gateway-transport-2026-10-02.md)
binds all four existing function routes to that fixed HTTPS prefix. Redirects are
not followed, actual streamed response bytes are capped at 64 KiB before retention,
and invalid UTF-8/JSON is rejected. One ten-second deadline covers headers and
body reads; late responses and stalled cancellation cannot extend it. The server
returns fixed diagnostics without exposing signed assertions or provider bodies,
preserves valid JSON/error statuses, and never retries a transport attempt.
A timeout is not proof that a remote economic or account mutation failed.
The complete package's 51 tests pass on Node 24 and pinned Node 22, with all six
isolated client builds passing. Hosted signed forwarding remains unverified.

The [browser redirect check](evidence/reddit-browser-redirects-2026-10-02.md) also
rejects redirects at all three browser Fetch sites before another origin or an
unrelated route can receive a request. Native HTTP and built-artifact Chromium
regressions verify zero destination requests; ordinary responses retain their
existing schemas and single-attempt behavior. A failed request does not establish
whether its initial server mutation committed. All 76 Reddit adapter tests and
149 Jest SDK/purchase/notification/matchmaking tests pass; Facebook/Jest bytes and
self-contained target content remain unchanged. All six private artifact audits
and the full Devvit package contract pass. Hosted approval remains separate.

Gateway assertions must remain fresh through replay-record persistence. The
[1 October verifier check](evidence/reddit-assertion-expiry-2026-10-01.md) rejects
requests that expire while their nonce is being written. A successfully written
nonce remains spent after that rejection; obtain a fresh server-signed request
rather than reusing the old assertion. Physical nonce cleanup remains separate
from the 60-second logical acceptance window.

The exact signed `gameplay.presence.poll` operation now has a server-owned quota
of 60 requests per user per UTC minute. This supports the required two-second race
polling plus bounded state changes and consent revocation. Other operations
retain their 20-request limit except Live PvP: its background update budget and
valid player-command budget are independently capped at 120 per minute. Requests are still signature-verified and replay
checked before quota consumption, and the larger budget cannot be selected by a
browser payload. The [presence quota check](evidence/reddit-presence-quota-2026-10-01.md)
records the reproduced failure and passing emulator tests. This backend fix is
prepared locally and needs the complete reviewed deployment unit before hosted
testing can prove the behavior. Rolling back to the old 20-request implementation
also requires handling any existing polling bucket above 20; the old validator
rejects those records even after the minute boundary until they are removed.


The [2 October live-action quota evidence](evidence/reddit-live-action-quota-2026-10-02.md)
reproduces player commands refused after exhausted polling. Valid signed guesses,
hints, skips and leaving now use a separate bounded internal quota; malformed
inputs retain the original budget. In-flight same-row updates are serialized
within each runtime while Firestore transactions remain the distributed authority.
The existing 64-request presence contention case passes with its cap intact;
failed turns release the queue. No client SDK, public operation or retention
change is required. Ship the reviewed backend unit before hosted verification.

The [1 October backend metadata review](../common/firebase-functions/evidence/provider-backend-readiness-2026-10-01.md)
found no deployed TTL on `redditGatewayNonces.expiresAt` or
`redditGatewayRateLimits.expiresAt`. Both unindexed policies are now committed for
the complete reviewed deployment unit. Nonce deadlines are 24 hours after issue;
quota deadlines are 24 hours after the current one-minute reset. Verify policy
activation and actual asynchronous deletion after rollout. The nested Reddit
profile cache retains bounded operator cleanup after its schedule was removed;
never apply a TTL to its enclosing `providerIdentities` record. See the profile
cleanup runbook below.

Firebase is the authoritative global identity, profile, economy, riddle, and race
store. Devvit Redis may cache installation/post state but must never be the canonical
balance, receipt, entitlement, or global account store. Logged-out players may use
local solo play only; valuable persistence and social actions require trusted Reddit
identity. Login reloads the post, so guest state must be preserved before prompting.

Devvit owns the webview CSP. Keep client requests same-origin and validate the built
package with `pnpm --filter @riddle-quest/reddit-app validate`; do not weaken the boundary
with a permissive HTML meta policy.

## Build and local verification

```bash
pnpm build:reddit
pnpm --filter @riddle-quest/reddit-app build
pnpm --filter @riddle-quest/reddit-app validate
pnpm --filter @riddle-quest/reddit-app playtest
```

The package must retain the inline localized launch entry, regular game entry, CJS
server bundle, generated licenses, reciprocal SDK/endpoint audit, critical-load
budget below 5 MB, and individual files below 100 MB. Browser evidence must use the
injected Reddit harness; Devvit playtest and uploaded evidence require multiple role
accounts on Reddit web and physical iOS and Android devices.

## Secrets and configuration

Only initial provisioning for a genuinely account-free app generates unrelated
high-entropy values for `REDDIT_GATEWAY_SECRET` and `REDDIT_UID_SECRET`. Store both in Firebase Secret Manager. The UID key is fixed
account identity material: current code has no key-version fallback or migration.
Never rotate it in place for existing accounts or deleted-generation mappings.
The setup wizard now checks existing UID metadata and preserves that key; initial
provisioning requires a separately reviewed account-free setup. Store only the matching
gateway value in the Devvit global secret setting `redditGatewaySecret`; the UID
secret never leaves Firebase. Never reuse historical Meta/Jest credentials.
Set the non-secret Devvit global setting `redditEnvironment` to exactly `sandbox`
for playtest builds or `production` for reviewed releases. Referral requests fail
closed when it is missing or invalid; the browser cannot override it.

`REDDIT_DISABLED_FEATURES` is the provider-scoped emergency deny list.
`REDDIT_APPROVED_FEATURES` is a second gate for approval-bound `commerce` and
`notifications`. An approval flag does not substitute for code, contract fixtures,
review, or device evidence. Ads are unsupported and must remain absent.

`REDDIT_COMMERCE_SANDBOX_ENABLED` must be explicitly `0` or `1`. A value of `1`
accepts commerce only when the signed Devvit session identifies the environment as
`sandbox`; it never enables production purchases. Production commerce additionally
requires `commerce` in `REDDIT_APPROVED_FEATURES`.

## Firebase deployment unit

The Reddit gateway depends on `exchangeRedditIdentity`, `deleteRedditAccount`,
`redditStorage`, and `redditGameplay`. These four current exports must appear in
the hosted deployment record. The profile-retention scheduler was removed on
16 October and is not a release prerequisite. Before uploading the Devvit package, run the
full Functions type, lint, unit/integration, rules, and deployment preflight, set the
two Reddit secrets, and deploy every new or changed Function in one reviewed release.
Record the project, revision, source commit, command output, and post-deploy probes.
Do not deploy a public gateway before the Devvit app identity and matching secret are
configured; an unusable public endpoint is not completion evidence.

## Hosted contract fixtures

Live PvP first-win referrals now use the existing `racePerformanceOutbox` event
and bounded recovery queue. A `reddit_live` receipt and immutable private match
binding commit with the normal win grant. Delivery rechecks provider ownership,
the private human winner, committed reward, retention, account deletion and the
Reddit referral switch before the idempotent 100/100 ledger. A solo or multiplayer
win can settle a previously verified binding; established multiplayer accounts
cannot create a new binding. Facebook keeps its own domain/binding/ledger, and
Jest creates neither live referral receipt. Deploy the producer and consumer
together and collect real signed post-entry/first-win acceptance; local emulator
and injected browser checks do not establish hosted approval. See
[Live PvP referral evidence](evidence/reddit-live-referrals-2026-10-02.md).

Capture real JSON for the active contracts without writing raw credentials or
account data to the repository. Pipe it through
`pnpm --filter @riddle-quest/reddit-app capture:contract <type> -`; standard input
and file input are bounded to 256 KiB. Retain only sanitized output in the private
receipt directory's `contracts/` until release completes. The capture command
strips credentials, provider IDs, profiles and URL query data and records a source
digest and timestamp.

Run `pnpm --filter @riddle-quest/reddit-app validate:release-contracts` to select
the same active types as publication: currently auth, post-entry and realtime.
The legacy `validate:contracts` checks all six types in the public evidence
directory. Structural validation does not establish successful provider behavior;
retain the real observation method, source version and scope. The
[29 November entry capture](evidence/reddit-entry-capture-2026-11-29.md) records
the historical version 29 inline-to-expanded transition. Those fixtures do not
establish version 30 acceptance. Active contract validation still fails with
`missing-reddit-contract-fixtures:auth,realtime`; successful authentication and
realtime captures remain blocked by domain approval.

Create an immutable private candidate from a clean committed worktree:

```bash
pnpm release:reddit
```

The command rebuilds the Reddit client and server from the same clean commit and
creates the read-only, SHA-256-bound handoff. It does not require hosted fixtures:
a private version is needed to collect those fixtures. Packaging and private
upload do not establish public acceptance. The current deployment is free play:
`payments: false`, no payment hooks/products registration, and Devvit session
projection disables commerce even if the preserved backend enables it.

Upload one unused numeric prerelease through the reviewed transport adapter:

```bash
pnpm --filter @riddle-quest/reddit-app release:upload <major.minor.patch.prerelease> <candidate-sha256>
```

The adapter extracts the immutable handoff into a private stage, checks its
manifest instead of recompiling, and invokes the pinned official CLI. Its local
pnpm workspace disables dependency verification/automatic installation before
scripts; `pnpm build` runs only the manifest verifier. Normal
Reddit HTML host-script injection remains enabled; its transformed bytes are
hashed separately. The exact server, entry documents, products file and runtime
assets remain bound to the reviewed candidate. No automatic retry is allowed.

A successful CLI result is `awaiting-host-proof`, not accepted. Under explicit
installation authorization, install that exact private version for observation,
then retain a structured browser observation of the canonical post's actual
iframe before and after installation. Verification requires the same post and
instance token, the exact slug/version encoded in the observed hostname, and a
fresh provider read confirming that subreddit runs the exact active version. It
then verifies the exact server code, bundle inventory and every transformed file
served from that observed origin. Media-registry content lookup is supplemental:
its record UUID is not the app/path mapping in the version bundle.

```bash
pnpm --filter @riddle-quest/reddit-app release:verify-remote <exact-version> <candidate-sha256> --host-observation build/.reddit-release-receipts/host-observation-<exact-version>.json
```

The observation JSON uses `schemaVersion: 1`, `provider: "reddit"`,
`method: "canonical-reddit-post-iframe"`, `appSlug: "riddle-quest"`, the exact
`version`, actual ISO `observedAt`, query-free canonical `postUrl`, and actual
`iframeUrl`. Its `previous` object retains the earlier observed `version`,
`postUrl` and `iframeUrl` from that same post. Record only actual observations;
no SDK global fields are required. The acceptance receipt retains this provenance
and its file hash. Verification-tool corrections can inspect the existing
candidate and stage without rebuilding or uploading another version.

Retain actual sanitized contracts in the private receipt directory's `contracts/`
and host acceptance in `hosted-evidence.json` until the release completes, so
collecting evidence does not change the reviewed source commit. Publication
requires auth and post-entry contracts, plus realtime when enabled. Payment and
refund fixtures are not applicable only when manifest payments are disabled;
notifications are not applicable only without a notification permission/trigger.
These exclusions are recorded in the publication attempt, not treated as passing
live checks. The existing role, client, deployment, fetch, policy and security
acceptance requirements remain; disabled payments require an explicit
`notApplicable.payments: "disabled-by-devvit-manifest"` host-evidence entry.

After the release completes, copy sanitized evidence into `docs/reddit/evidence/` for the public record. The legacy `release:promotion` command retains the historical all-capabilities and progress-tracker checks; the guarded `release:publish` command applies the active-capability requirements above, including the four-Function/four-rules deployment record and Reddit web plus physical iOS/Android acceptance. Neither command establishes public approval by itself.

## Deletion and privacy

In-game deletion is signed by trusted Devvit context. Firebase advances the provider
account generation before cleanup, removes the generation's account data and cached
profile, and makes stale retries unable to delete a recreated generation. A fresh
explicit start creates the next generation with 300 coins. Provider identity records
are server-readable only. Reddit ID and sanitized profile cache never enter browser
responses; the profile cache expires after 24 hours and accepts only approved HTTPS
Reddit image hosts. See `privacy-data-inventory.md` for retention caveats.

## Reddit profile cleanup

The [1 October retention evidence](evidence/reddit-profile-retention-2026-10-01.md)
records the earlier scheduled cleanup implementation and emulator verification.
The [16 October demand-only deployment](../common/firebase-functions/evidence/firebase-demand-only-2026-10-16.md)
removed that schedule. Only request-time logical expiry, account deletion and the
bounded operator command remain; untouched expired caches are not guaranteed
automatic physical deletion.

The operator command selects at most 50 expired Reddit caches, re-reads each
mapping in a transaction, and removes only `redditProfile`. Concurrent refreshes,
deleted mappings, account generation, raw provider identity, Firebase UID and
every other provider remain intact. Before using its indexed scan, verify the
`providerIdentities` composite index for ascending `provider` and ascending
`redditProfile.expiresAt` is READY. The [1 October index review](../common/firebase-functions/evidence/provider-iam-readiness-2026-10-01.md)
found it absent; that historical observation is not current readiness evidence.

The operator command defaults to a read-only dry run and requires an explicit
project. Apply requires the same project confirmation and accepts no clock override:

```bash
pnpm --dir firebase-functions reddit:profiles:retention --project riddle-quest-ec2b2
pnpm --dir firebase-functions reddit:profiles:retention --project riddle-quest-ec2b2 --apply --confirm-project riddle-quest-ec2b2 --limit 50
```

Only aggregate counts are emitted. An `invalid` count requires investigation of
malformed state or failed transactions; do not discard a mapping to clear a cache.
`complete: false` means the bounded page has a backlog or failure. Monitor those
counts and repeat bounded apply pages as required. The 50-record operator-page budget
makes no exact physical deletion deadline; social reads already suppress the cache
at its 24-hour logical expiry. Missing/malformed expiry fields need separate
operator inspection. Never configure identity/account TTL or recreate missing rows.

## Release and retry barrier

Run `pnpm release:reddit` only from a clean committed worktree. It creates a
SHA-256/commit-bound receipt and read-only candidate handoff, then stops. The legacy
package `release:gate` delegates to the same candidate command. Bare direct
mutation commands and `prepublishOnly` still fail closed; guarded upload/publish
commands require the exact candidate hash and an explicit unused version.

The transport and legacy journal resolver share an exclusive lock. `playtest:upload` now aliases the guarded upload and requires both version and candidate hash; bare `playtest` is disabled. Before
transmission the adapter flushes an immutable attempt record. Missing/ambiguous
outcomes and `awaiting-host-proof` block every later transmission. Read-only
verification can settle the exact recorded version; it never uploads again.
Unexpected provider results remain unresolved for inspection.

If a failed command never created its version, use
`release:resolve-absent <exact-version> <candidate-sha256>`. This read-only provider
check requires both authoritative `not_found` for that exact version and its
absence from the authenticated owner's same-app version inventory, paginated
with explicit offsets until an empty page, before recording an immutable
`confirmed-absent` resolution. The original attempt, ambiguous outcome, logs and
stage remain intact. That version can never be reused; a later attempt requires
a new explicit version. Network failures, denied access and incomplete responses
cannot clear the barrier.

After committing later documentation or evidence, retain the candidate's source
revision. Future publication must use a clean checkout of that exact revision
with its candidate, receipts and acceptance evidence restored to their private
locations. An evidence-only commit does not authorize rebuilding or uploading a
replacement candidate merely to advance the release checkout's HEAD.

`release:publish <major.minor.patch> <candidate-sha256>` requires real enabled
contract fixtures, hosted acceptance, and a verified private candidate with the
same source and artifact. It performs the CLI's normal policy/account checks and
submits a new stable version for public review. It does not promote the previous
private version. The stable version must independently pass exact-runtime
readback before its transport is accepted, and provider review/publication state
must be observed separately. The CLI's source ZIP contains a reviewed Git export,
licenses and build inputs, without environments, backend provider-server source,
private receipts or ignored artifacts. The stage's package build command verifies
files; reproduction uses the pinned source revision in the full repository.
Uploads, installation and publication still require explicit user authorization.
A local or private acceptance result is never a claim of public approval.

## Monitoring and incidents

Follow `reddit-incident-response.md`. Watch structured gateway failures, signature
rejections, rate-limit spikes, deletion retries, upstream latency/timeouts, and
unexpected capability exposure. Logs must not contain raw Reddit IDs, assertions,
gateway secrets, profile names/photos, guesses, or purchase material.


## Live account-deletion verification

The [2 October live-data cleanup evidence](../common/hosted/evidence/live-race-deletion-2026-10-02.md)
covers real server matchmaking, deletion and surviving-player economy/referrals.
The guard and lease drain precede the live-data sweep. Searching tickets, active
pointers, queue references, copied match identity/progress, invitations, challenge
push metadata and game-owned board entries are covered. Unfinished matches close
without a new grant; already committed surviving results remain intact. An
anonymous cancelled creator deck preserves independent Facebook score validation.

Ship the live participant index, cleanup, native score validator and Firestore
TTL/collection-group policies together. Historical unindexed records are paged;
missing root expiries are restored from their original source deadline or accepted
start, without extending retention from deletion time. Verify deployed indexes,
TTL readiness and an actual deletion retry in the reviewed backend release.
The emulator does not prove provider-side erasure or message/score retraction.

The later [Facebook score recovery regression run](../facebook/evidence/facebook-live-score-recovery-2026-10-02.md)
also passes the existing Reddit live referral ledger, deletion and shared gameplay
cases. Facebook tournament recording and referral switches are independent;
Reddit retains its own referral switch and hash domain. The fresh Reddit artifact
passes its explicit provider-boundary audit and injected browser journey.


The [Reddit Live PvP tournament follow-up](evidence/reddit-live-tournaments-2026-10-02.md)
restores the authenticated daily board and eligible private live scoring for both
winning seats. The existing winner outbox records before referral settlement and
acknowledgement, with independently controlled tournament/referral switches,
full frozen-source validation, original expiry and no additional currency grant.
The signed HTTP recorder now returns only strict public fields and holds the
same account-operation lease as delivery; deletion drains and sweeps its entry.
The shared board contains no SDK; Facebook native presentation stays in its own
adapter. Real cross-provider/gateway/deletion checks pass 119 cases, both injected
provider browsers and all six isolated artifact audits pass. Ship the reviewed
backend/client unit and verify hosted signed forwarding and device acceptance.

The [recent Live PvP history follow-up](../common/hosted/evidence/live-race-history-2026-10-02.md)
restores Activity alongside Play and the game-owned Tournaments board. The
browser reads only `/api/game/race.live.history`; the trusted signed gateway
returns a bounded locale-bound public projection without rival account IDs,
answers, copied stale identity or new grants. Owner deletion rejects the read;
bilateral blocks and unavailable accounts retire opponent presentation/actions.
History uses the existing default gateway budget, with no additional host or
Firebase browser SDK. Local emulator/browser checks and all six isolated builds
pass. The [live rematch follow-up](../common/hosted/evidence/live-race-rematches-2026-10-03.md)
adds a prior-human reserved lobby and explicit in-game inbox acceptance through
the existing signed same-origin join/inbox/preview routes and account-operation
lease. It adds no provider notification outbox or browser SDK. Stable retries,
strict public projections, bilateral blocks and real cleanup for either deleting
player pass in 64 emulator cases; both provider browser journeys, six selected
Jest regressions and all six isolated builds/audits pass. Hosted signed forwarding,
index readiness, deployed-source equivalence and device acceptance remain pending.

For the shared presence mirror rollout, use the [presence permission reconciliation runbook](../common/hosted/presence-visibility-reconciliation.md) after the matching backend/rules are staged and older writers have drained. Its local verification does not establish hosted inventory coverage or acceptance.
