# Riddle Quest for Reddit

Solve word riddles directly in an interactive Reddit post. Read the clue, enter
your answer, and use the letter feedback to narrow down your next guess. You have
five attempts to solve each riddle.

## How to play

1. Open a Riddle Quest post and select **Play** to expand the game.
2. Read the riddle and submit a word. Letter feedback distinguishes the correct
   position, a letter elsewhere in the answer, and a letter absent from the answer.
3. Use that feedback for your remaining guesses.

Logged-out players can try local classic play. Guest progress stays on the device;
coins, purchases, daily challenges, leaderboards, and multiplayer are unavailable.
Log in through Reddit to use a saved game account. Guest coins or purchases never
transfer because guest play does not grant them.

The game includes 16 interface languages, right-to-left layout for Arabic,
and a reduced-motion preference. The Reddit version contains no ads.
Gold purchases appear only when server configuration and Reddit approval permit
them. Push notifications are not integrated and require Reddit's gated beta
approval before activation.

## Community setup

After installation or an upgrade, the app creates or reuses its game post.
Moderators can also select **Create Riddle Quest game** from the community menu
to open that post. The app reuses the installation's existing game post rather
than creating a new one each time the menu action runs.

Stable version **0.0.2** is installed in the private test community and submitted
for public-listing review. Reddit shows **In Review**, with requested visibility
**Public** and actual visibility **Private**. Public availability awaits Reddit's
decision and verification.

## Review request: pending backend permission

Signed-in startup is currently blocked by the pending `roobsworld.com` HTTP
fetch exception, for the configured `www.roobsworld.com` gateway. Reddit's
server rejects that outbound request with `domain-not-allowed`; the same-origin
game cannot finish loading the player's account. Please review the narrow
first-party backend exception described under **Fetch Domains** below as part
of this submission. The game's current limitation is disclosed for review and
must not be interpreted as successful hosted gameplay acceptance.

Payments and notifications are disabled. The review submission preserves the
existing Firebase account/economy authority and does not route around Reddit's
domain restrictions. Full signed-in gameplay and realtime acceptance still need
to be recorded after permission is granted.

## Implementation and review notes

The [API and Google ads audit](reddit-api-ads-audit-2026-11-30.md) records the
latest useful API improvements and why Google ads cannot be served in the
standard Devvit Web runtime. No Google ads are active in this build.

See the [stable SDK API integration inventory (29 November 2026)](reddit-api-integration-2026-11-29.md) for the current branch's implementation scope, native API contracts, unsupported ads and provider approval gates.

Stable version **0.0.2** retains an explicit native Share action after a
confirmed, acknowledged win, the `_direct_launch` configuration for the expanded
game, and server-reconciled native product discovery with fresh checks before
checkout. Payments remain disabled. These source and package changes do not
establish successful hosted gameplay, mobile direct launch or payment acceptance.

The [gateway routing verification (29 November 2026)](evidence/reddit-gateway-routing-2026-11-29.md) records the approved-host routing correction and unsigned request checks. Routing evidence does not establish authenticated gameplay or Reddit approval.

This package is the Devvit Web container for the Reddit target. The webview client composes shared feature components through the root Vite configuration. Its `platforms/web/reddit/build/dist` output is staged as separate inline and expanded entry points. The
request-scoped server owns every `/api/*` call. Browser code must never contact Firebase or another
external origin directly.

Local builds do not prove Reddit approval. Upload, playtest, payment, fetch-domain, and physical-device
evidence belong in `docs/reddit/reddit-games-progress.html`.

## Fetch Domains

- `www.roobsworld.com` — The request-scoped Devvit server uses four fixed HTTPS
  gateway endpoints on this host to exchange trusted Reddit identity and access
  the existing global Firebase authority for player
  storage, gameplay, account deletion, purchases, referrals, races, moderation,
  and presence. The browser never contacts this host directly. Devvit Redis is
  installation-scoped and cannot safely replace the existing cross-platform,
  transactional account/economy authority.

### Requested exception and endpoint scope

This is a request for a limited-scope first-party backend exception. The exact
hostname above serves a fixed, signed gateway for this game project and is the
only external host configured in this Reddit package.

| Endpoint | Purpose |
| --- | --- |
| `exchangeRedditIdentity` | Validate the signed Reddit context and establish the game account/session and enabled capabilities. |
| `redditStorage` | Read, write, and clear that player's game preferences and stored player projection. |
| `redditGameplay` | Execute allowlisted gameplay, profile, economy, payment/refund, referral, race, and presence operations. Availability depends on server capability configuration. |
| `deleteRedditAccount` | Delete the player's game account through the account-generation and cleanup flow. |

The capability needed is a transactional account/economy authority shared across
Reddit installations and used by the existing game services. Devvit's
installation-scoped Redis is used for the installation's canonical post reference;
it is not the authority for balances, purchase receipts, or player progression.
This architectural requirement is the basis for the exception request. Reddit
must determine whether it qualifies under its HTTP Fetch Policy.

### Data sent and request controls

The Devvit server sends the app, installation, subreddit, post, and Reddit user
identifiers with the requested operation, issue time, random nonce, payload hash,
and an HMAC signature. Identity exchange can include the current user's Reddit
username and a validated Reddit-hosted avatar URL. Operation payloads contain
the relevant game preferences, gameplay inputs, or commerce/referral/race data.
These requests therefore transmit Reddit user data to the game's Firebase backend.

The browser calls only same-origin `/api/*` routes. It does not supply the trusted
Reddit identity, select an external destination, or receive the gateway signing
secret. The server constructs the fixed Firebase destinations and signs each
operation; the Firebase handlers validate assertions and replay constraints.
Purchase grants and refunds are server-authoritative and idempotent. Anonymous
sessions use isolated local classic play without an identity exchange.

### Current review status

The authenticated API readback at **14:41:26.682 UTC on November 29, 2026**
reports the normalized `roobsworld.com` fetch request as **PENDING**.
At **14:43 UTC**, the authenticated owner dashboard showed stable **0.0.2**
**In Review**, with requested visibility **Public** and actual visibility
**Private**. The official CLI upgraded `r/riddle_quest_dev` to that version;
the same canonical post displayed its version-0.0.2 frame at
**14:45:04.406 UTC**. Exact verification passed at **14:45:38.859 UTC**:
the server and all 430 hosted client files match the retained candidate.
See the [public-review submission evidence](evidence/reddit-public-review-0.0.2-2026-11-29.md).

The existing public `r/RiddleQuestGame` community was subsequently upgraded from
**0.0.1.20** to **0.0.2**, preserving its sole game post. Exact hosted verification
passed at **16:15:08.425 UTC**, so both installations now serve the submitted
candidate. The app remains **Private / In Review**, the domain request remains
**PENDING**, and the existing deployment environment remains **sandbox**. See the
[community upgrade evidence](evidence/reddit-community-upgrade-0.0.2-2026-11-29.md).

No successful gameplay acceptance is claimed. The upgraded community post's
version **0.0.2** expanded game still displayed **Could not connect**. The earlier
version **0.0.1.30** CLI log at **12:07:59.515 UTC** recorded an outbound
`domain-not-allowed` rejection before an HTTP response; that remains historical
server-cause evidence, not a fresh version-0.0.2 diagnosis. See the
[version 30 evidence](evidence/reddit-private-version-30-2026-11-29.md).
Auth/realtime and role/device acceptance remain missing. The dashboard
observations below are earlier history.

On November 29, 2026, the authenticated owner browser opened
[Developer Settings](https://developers.reddit.com/apps/riddle-quest/developer-settings).
Payments displayed **Not eligible**. The older Cloud Functions domain displayed
**Rejected**, and `www.roobsworld.com` was not listed; approval for the current
host is therefore not established. Review Status showed private version `0.0.1`
uploaded and ready to submit, and private version `0.0.1.23` as a playtest.
Neither state establishes public availability.

The current source calls `www.roobsworld.com`. The November 29
[routing check](evidence/reddit-gateway-routing-2026-11-29.md) confirms all four
unsigned gateway POSTs return HTTP 401 `signature-required` without a redirect.
This proves routing and rejection of unsigned requests, not authenticated
forwarding or Reddit fetch approval. The Developer Settings HTTP 403 recorded
on October 1 is historical and was not reproduced in the November 29 owner session.
Run `pnpm check:hosted-gateway` before a private playtest upload; it requires an
unsigned POST to receive the proxy's JSON `signature-required` response. A local
build or a new upload does not establish fetch approval or hosted availability.

## Policies

- Terms and conditions: https://roobsworld.com/riddle-quest/terms
- Privacy policy: https://roobsworld.com/privacy
- Data deletion requests: https://roobsworld.com/contact

Terms and privacy URLs remained configured in the authenticated app API on
November 29, 2026. The public-page HTTP 200 checks and content review were recorded
on October 1; no new public-page availability check is claimed here. That earlier
review covered Reddit context, Firebase processing, progress, Gold receipts,
deletion, fulfillment and refunds.
Operational privacy claims and the requested fetch exception still need owner
and Reddit review.
A private playtest or upload must not be represented as policy approval.

The Reddit package owns a target-specific third-party notice generated from its production dependency
graph. `stage:client` supplies the Reddit notice so the uploaded client remains attributed without
adding Devvit dependencies to other targets.
