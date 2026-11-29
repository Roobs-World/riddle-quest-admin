# Reddit private deployment 0.0.1.30 — 29 November 2026

Version **0.0.1.30** is READY/private and installed in `r/riddle_quest_dev`.
The existing [game post](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/)
serves this version. Exact remote verification accepted the server and all
430 client files at **12:08:56.852 UTC**. This is a private deployment, not public
approval or successful gameplay acceptance.

## Relevant Devvit integrations

- Confirmed victories now offer an explicit, translated Share button using the
  existing native share sheet. Sharing waits for completion acknowledgement and
  excludes pending guesses, answers, board data and session tokens.
- Protected `/api/commerce/products` discovers the configured native products,
  checks environment, consumable type, Gold currency, exact price and unique
  allowed SKU, then returns bounded display fields. The browser validates that
  projection and refreshes availability before native checkout. Firebase remains
  authoritative for coin grants; `permissions.payments` remains **false**.
- Checkout captures the initiating view owner and checks it after asynchronous
  work. A closed, deleted or retired session cannot open a delayed purchase sheet.
- `_direct_launch` points to the existing expanded `game.html`, with a package
  guard enforcing that configuration. The ordinary inline splash is retained.
  This does not establish Direct Launch acceptance on mobile discovery surfaces.

Identity, saves, canonical posts, native navigation, invitations, realtime and
order recovery retain their existing integrations. Unapproved payments,
notifications and Journeys remain inactive. The
[API inventory](../reddit-api-integration-2026-11-29.md) distinguishes actual
consumers, provider gates and APIs without a game consumer.

## Validation and startup limitation

The immutable clean-source build passed shared/client/server type checking,
platform layout and target boundaries, license and 16-locale audits, client
isolation/same-origin inspection and package validation. The client contains
430 files / 3.98 MB, with 0.66 MB initial resources. The complete Devvit package
contains 431 regular files / 7.68 MiB. Whitespace checks and focused code review
passed. Existing bootstrap/browser mock responses were updated for product
discovery; **no test suite or browser harness was run**.

Ordinary desktop observation confirmed the new splash and expanded game URLs.
The game still shows **“Could not connect.”** The pinned official CLI's server
log at **12:07:59.515 UTC** records:

```json
{"event":"rq-reddit-startup","runtime":"server","phase":"session","status":502,"category":"gateway-unavailable","gateway":{"source":"transport","stage":"fetch","cause":"domain-not-allowed"}}
```

The official account read at **12:07:01.336 UTC** reports the normalized
`roobsworld.com` fetch request as **PENDING**, last updated **04:06:29.806 UTC**.
Its configured destination is `www.roobsworld.com`. The former Cloud Functions
host remains denied. The normal request fails before receiving an HTTP response;
local code and private installation cannot grant Reddit's domain approval.

Active contract validation still fails with
`missing-reddit-contract-fixtures:auth,realtime`. Existing limited post-entry
fixtures belong to version 29 and do not establish this candidate's hosted
acceptance. Successful signed-in startup, exact-candidate role/device evidence
(including physical iOS), and the remaining release records and approvals are
still required. No unavailable evidence was synthesized or marked passed.

## Exact deployment bindings

| Binding | Value |
| --- | --- |
| Source commit | `ec9072a8d9979649c66ed4d4bc6a99321f2d059a` |
| ZIP SHA-256 | `c4e2916b16fc2bc5daa38b31213b639c1e1b16bb6c7f90346445580a225680c8` |
| ZIP size / entries | 3,291,405 bytes / 440 |
| Provider version ID | `62113343-a95c-4e37-959b-80be6b9b140d` |
| Installation ID | `bcf45ba7-96e4-4e0e-97e4-89b769d1b38b` |
| Server SHA-256 | `b77f7db22836c5d42f5a63c3bd2f7c858b8d14b5c376965999019fcf366ce2fd` |
| Client manifest SHA-256 | `1be7a9f9c9143f317a380b7dcd09db9a2f5d5004f7af4dbbb3595e167603cdba` |
| Accepted receipt SHA-256 | `43f1f1ab613e2734b85e0deb56af7e5dd907690392be9d5f19480d0a6aac7cdd` |

At **12:07:57.715 UTC**, the canonical post's observed frame was
`https://riddle-quest-jkd778-0-0-1-30-webview.devvit.net/splash.html`.
The prior version 29 frame on that same post was observed at **12:01:15.663 UTC**.
The verifier confirmed the exact active installation at **12:08:26.241 UTC**
before comparing hosted bytes. Private receipts and the immutable candidate
remain under `platforms/web/reddit/build/.reddit-release-receipts/`.
Build, upload, installation, verification and bounded diagnostic logs remain
under `/tmp/rq-reddit-*-30-2026-11-29.log`.

No Firebase code, configuration or deployment was changed. No duplicate game
post, new permission, paid transaction or public publication was performed.
