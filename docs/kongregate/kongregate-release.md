# Kongregate release

Riddle Quest's Kongregate target uses the shared local game with an isolated
Kongregate adapter. It must build its own SDK-integrated artifact; the older
provider-neutral review ZIP is not this release.

As rechecked on 30 November 2026, the owner is signed in and the developer application for
Riddle Quest / Roobs World was submitted. Kongregate displayed **Application
Submitted**; developer approval is pending. No game upload, private preview,
game review submission or public publication has been established. Build and hosted
acceptance must be recorded separately; this runbook is not a passing receipt.

The [30 November candidate evidence](release-evidence-2026-11-30.md) records the
Kongregate-only branch, current production package and remaining checks. The
[29 November evidence](release-evidence-2026-11-29.md) records the original
candidate and developer-application submission.

## Source and artifact

Work from the owner-authorized `kongregate-release` branch. Provider code and packaging belong in
`platforms/web/kongregate`; common gameplay remains in `src`.

```bash
pnpm build:kongregate
pnpm release:kongregate
```

The release command prepares a clean-source, hash-bound local handoff. It does
not upload or publish. The expected upload is
[build-kongregate.zip](../../platforms/web/kongregate/build/build-kongregate.zip),
with `index.html` at the ZIP root and the complete generated asset tree. Use the
candidate's recorded SHA-256 and source commit when recording the hosted result.
Do not replace it with another platform's ZIP.

The companion manifest is `build-kongregate.zip.manifest.json`. Immutable copies
are retained as `build/.kongregate-release-receipts/artifact-<sha256>.zip` and
`artifact-<sha256>.json`. `pnpm audit:kongregate-artifact` checks the generated
artifact; its pass is separate from successful provider-hosted operation.

Kongregate's current HTML5/WebGL upload limit is 1 GB. It accepts either a single
`index.html` or a ZIP containing one at the root. External resources, including
the SDK, must use HTTPS. The old 50 MB/800-pixel FAQ is not the current upload
contract. See the [2026 upload guide](https://blog.kongregate.com/hc/en-us/articles/44404778564109-UPLOAD-How-to-complete-the-game-information-Step-3-Alpha),
[size limit](https://blog.kongregate.com/hc/en-us/articles/44514810779661-UPLOAD-What-is-the-maximum-game-size-I-can-upload)
and [HTTPS guidance](https://docs.kongregate.com/docs/hosting-your-game-securely).

## Integration contract

The adapter is intended to provide these existing game features:

| Feature | Kongregate contract |
| --- | --- |
| Initialization | Load `https://cdn1.kongregate.com/javascripts/kongregate_api.js` once; call `kongregateAPI.loadAPI(callback)`, then `getAPI()` after the callback. |
| Player presentation | Read `services.getUserId()`, `getUsername()` and `isGuest()`. Guest ID is `0`; names are not identity keys. |
| Sign-in | An explicit player action calls `services.showRegistrationBox()`. A `login` listener observes guest conversion without reinitializing the SDK. |
| Saves | Store validated progress locally, separately for each Kongregate user and the guest. This is browser-local storage, not Kongregate cloud save or a verified server account. |
| Readiness and progress | For signed-in players, submit `initialized = 1` after readiness and the three validated saved progress maxima at session readiness and after a committed win. Guests do not submit statistics. |
| Lifecycle | Use browser visibility and focus handling. No documented web `gameReady`, pause or resume API was established. |
| Privacy | Display the fixed Privacy Policy link in the game and store description. |

The [JavaScript API](https://docs.kongregate.com/docs/javascript-api) requires
Kongregate hosting/preview for real integration. A local SDK stub or callback is
not evidence of a host connection. [Player identity](https://docs.kongregate.com/reference/client-api-services-getuserid)
and [login events](https://docs.kongregate.com/reference/client-api-services-addeventlistener)
are documented client interfaces. The live SDK inspected on 29 November has
`addEventListener` but no `removeEventListener`; keep one SDK listener with local
subscriber cleanup and retired-session guards.

The inspected unversioned CDN script was 72,464 bytes with SHA-256
`3f9fdb9b8676c5aa50dcf262496c70d59c1673199674de336110066bafd320a7`.
This records the source inspected, not a promise that the remote script is
immutable. Its `isKongregate` and `isConnected` helpers are implementation-visible
but absent from the current method reference. Neither authenticates a backend
account. No game-asset hostname allowlist was established by the documentation.

Client identity must never authorize server data or paid grants. A future
server-account integration would require the
[server-only authentication endpoint](https://docs.kongregate.com/reference/server-api-authenticate)
with a private API key. This local target does not collect that key or a game
authentication token. Local saves must not cross account boundaries when the
player signs in or changes accounts.

## Configure statistics

Create the following exact names in Developer Portal → game → Manage Statistics.
All use **Max** aggregation; repeat submission then cannot add duplicate wins.

| Name | Value | Display in leaderboards |
| --- | --- | --- |
| `initialized` | `1` once per signed-in account after successful game readiness | No |
| `RiddlesSolved` | Saved total wins | Yes |
| `HighestClassicLevel` | Highest saved Classic level | Yes |
| `BestDailyStreak` | Best saved daily streak | Yes |

Send finite, non-negative safe integers through `stats.submit(name, value)`.
Progress maxima are resubmitted after validated save loading and any required
recovery writes have completed, and after a committed win. This recovers missed
submissions without inventing a win or granting rewards. Guest progress stays
local and is not submitted. See the [submission checklist](https://docs.kongregate.com/docs/submission-checklist-1).
Kongregate owns the leaderboard display; these statistics do not award game
currency or prove server-authoritative results. The call has no delivery callback.
Actual receipt must be observed in the hosted preview. Badge selection and the
special initialized-stat ratings filter are controlled by Kongregate, not enabled
by sending a number. See [statistic configuration](https://docs.kongregate.com/docs/concepts-statistics)
and [client submission](https://docs.kongregate.com/reference/client-api-stats-submit).

## Capabilities kept inactive

There are no ads, purchases, external login systems, push notifications or other
providers' SDKs in this target. Local coins are earned through gameplay.

Kreds commerce needs approval, native product configuration and authoritative
purchase verification/recovery; it is not enabled by this release. See
[integration requirements](https://docs.kongregate.com/docs/integration-overview)
and [virtual goods](https://docs.kongregate.com/docs/concepts-virtual-goods).

Public material mentions possible cloud-save and matchmaking programs, but no
usable current web API contract for them was established. Do not invent methods,
count a marketing reference as integration, or treat legacy shared-content
publishing as private save storage. See the
[program overview](https://blog.kongregate.com/hc/en-us/articles/44216859526797-ROYALTY-How-do-the-Revenue-Share-Programs-work).

## Portal submission and acceptance

1. Sign in to the owner's Kongregate account and establish developer approval.
2. Prepare [store information and assets](store-listing.md). Select HTML5/WebGL
   and Puzzle. Keep exclusivity and Virtual Goods requests off for this release.
3. Review the Game License & Upload Agreement before uploading. Upload itself
   accepts the agreement; the later Publish button is not the first commitment.
4. Upload the exact candidate to create a private Preview. Configure its four
   statistics, then observe the real SDK connection, identity, saves and gameplay.
5. Submit the reviewed preview for Kongregate review. Publish only when the
   provider has approved it and any required payment/account details are complete.

This follows the current [submission process](https://blog.kongregate.com/hc/en-us/articles/44395849259661-SUBMISSION-How-do-I-submit-a-game-to-Kongregate-It-s-Easy)
and [Upload Agreement](https://blog.kongregate.com/hc/en-us/articles/44438112016397-Game-License-Upload-Agreement).
No unattended public deployment API was established. Do not equate packaging,
upload, review submission and publication.

Hosted acceptance must include guest play; explicit login; account changes with
separate saves; refreshing saved progress; storage failure/recovery; real stat
receipt; Classic and Daily completion; keyboard/touch input; responsive frame
layout; hidden-tab pause/resume and reduced motion; and the in-game privacy link.
Do not record these as passed from a mocked SDK or local artifact audit. Existing
repository instructions separately govern when test suites may run.

Record the candidate SHA-256, source commit, portal game identifier, preview URL,
stat definitions and observed review/publication state with the results. Never
include private API keys, authentication tokens or guest preview access keys in
public evidence.
