# GameMonetize release

Updated 30 November 2026. `deploy/gamemonetize` owns a native GameMonetize SDK
runtime for the existing Classic/Daily release. It replaces the neutral review
archive. No account, assigned Game ID, upload, activation or publication has been
verified. New account registration uses the owner-requested email in the release
tracker; inspect existing accounts before creating a duplicate.

## Supported API consumers

The official JavaScript integration loads `https://api.gamemonetize.com/sdk.js`
once after setting `window.SDK_OPTIONS` with the configured `gameId` and `onEvent`.
The runtime consumes all three documented events: `SDK_READY`, `SDK_GAME_PAUSE`
and `SDK_GAME_START`. It calls `sdk.showBanner()` synchronously from a player's
Classic/Daily start or completed-result transition. Despite its name, this is the
provider's documented advertisement request method; it is not a custom display
banner or an independently loaded advertising network.

A request pauses the game before invoking the provider. Pause events also mute
game audio and pause game-owned media. Resume events release the pending
transition while retaining page-hidden pauses. Duplicate clicks are coalesced;
React remounts do not initialize another SDK; a retired session cannot resume its
old transition. There is no timer-triggered or mid-round ad request. The provider
controls delivery and frequency. No rewards are granted for requesting or ending
an ad: this SDK documents no verified rewarded-ad completion contract.

If the SDK is blocked, the game remains playable without ads. If an invocation
throws or no ad-start/completion event arrives within 12 seconds, the runtime
retires further ad requests for that page session. An already started ad remains
paused until the documented `SDK_GAME_START` event; it is never unmuted by a
watchdog. Late provider events are still honored. This avoids overlapping
requests when the API supplies no request ID or documented failure callback.

The official public SDK documents no account, cloud-save, leaderboard, shop,
purchase or multiplayer API. Those services are not invented. This target keeps
180 Classic riddles, Daily puzzles, hints, achievements and browser-local progress
in 16 locales, with `riddle-quest:gamemonetize:save:v1` storage. Its local coins are
not paid currency. The target does not claim parity with the Firebase-backed
online multiplayer/shop build. It includes no other platform SDK, independent
Google ads, analytics, browser push, or backend secrets.

Storage access failures are not treated as an empty save: a failed read shows the
existing load-failure/retry screen. A failed write remains in the shared save gate
and blocks progress-changing controls until recovery. Invalid/future save formats
require the existing explicit reset flow. The SDK port forwards audio and pause
state to the shared boot controller, which pauses the actual authority and makes
the game view inert. Its browser audio presentation follows the same state;
previously paused media is not autoplayed on resume.

## Public game configuration

`platforms/web/gamemonetize/config.json` intentionally contains `gameId: null`.
Create/access the real provider game record and copy its assigned Game ID into
that tracked public configuration, then commit it. The application accepts a
bounded URL-safe opaque identifier, rejects common placeholder values, and keeps
it as a string. This is an internal input policy, not a claim that the provider
specifies a numeric or fixed-length format. Never insert sample IDs or secrets.

The configured ID is embedded in the entry's meta tag and checked against source
by the artifact audit. There is no environment override. With the ID absent,
building yields an SDK integration candidate whose startup fails with existing
localized error copy before loading an unregistered SDK. Packaging refuses the
missing ID before building a release ZIP. A real ID still needs provider-side
Verify Game acceptance; non-placeholder syntax alone does not prove assignment.

## Build and release

```sh
pnpm build:gamemonetize
pnpm audit:gamemonetize-artifact
pnpm release:gamemonetize --dry-run
pnpm release:gamemonetize
```

The final command requires `deploy/gamemonetize`, a configured ID and the same
clean commit before and after the build/package. It audits the final emitted
modules, all 16 content packs, runtime URLs, file inventory and hashes. ZIP entry
names and extracted bytes must match that audit. Immutable archives/receipts are
retained under `platforms/web/gamemonetize/build/.gamemonetize-release-receipts/`;
the latest handoff is `build/build-gamemonetize.zip` with its adjacent manifest.
The 50 MB budget is an internal conservative limit, not a documented provider cap.

In the authenticated provider dashboard, create the real game, upload the exact
ZIP with `index.html` at its root, use **Verify Game**, inspect the hosted game and
SDK lifecycle, then request activation. Review the actual agreement and keep
distribution nonexclusive. Record the assigned game record, artifact hash,
verification outcome, review status and actual public URL separately. Do not
claim hosted advertising or publication from a local build.

## Official contract sources

Reviewed 30 November 2026:

- [Current SDK entry and dashboard procedure](https://gamemonetize.com/sdk)
- [Official JavaScript SDK documentation](https://github.com/MonetizeGame/GameMonetize.com-SDK)
- [Developer programme](https://gamemonetize.com/developers)
- [Provider FAQ](https://gamemonetize.com/faq)

The official SDK page links the MonetizeGame repository and states February 2026
as its latest SDK update. A read-only sample of the official runtime was 434,300
bytes, SHA-256 `5e4c72efe5d28c256d7b769c863dbde2f51e39a2fc1bddd844b5d07969dfe798`.
It was inspected as source, not executed or copied into the artifact. The CDN URL
is provider-managed and mutable; this sample hash is research evidence, not a
runtime integrity pin or hosted acceptance claim.

Exact local build and remaining activation gates are recorded in the
[30 November build evidence](build-evidence-2026-11-30.md).
