# GameDistribution release

Updated 30 November 2026. The owner requested a dedicated `deploy/gamedistribution`
branch using GameDistribution's official APIs. This branch now contains an actual
SDK build, replacing the earlier copied neutral review archive. It is not uploaded,
activated or public. New registration uses the owner's requested email recorded in
the release tracker; do not create a duplicate account.

## API integration

The game loads the official SDK once from
`https://html5.api.gamedistribution.com/main.min.js`, after setting `GD_OPTIONS` and
before game interaction. It handles `SDK_READY`, `SDK_ERROR`, `SDK_GAME_PAUSE`,
`SDK_GAME_START` and ad errors. `gdsdk.showAd()` is called directly from a player's
classic/daily start or completed-result button, never automatically on a timer or
in the middle of a round. The SDK controls actual ad delivery and frequency.

A shared optional natural-break callback suspends the selected transition until
the host settles it; double clicks are coalesced and retired React sessions cannot
resume old transitions. The SDK port synchronously pauses game authority and mutes
its audio during a request/ad, resumes only when appropriate, and also preserves
browser-hidden pauses. A blocked or unavailable advertising SDK leaves the game
playable with no reward or ad-delivery claim. A request without an ad-start event
has a bounded 12-second wait; an active ad waits for the SDK completion/error.

GameDistribution does not expose the game's canonical identity, multiplayer or
cloud save through this documented SDK. This target retains the existing
self-contained classic/daily experience, 180 classic riddles in 16 languages,
local progression, achievements and target-scoped browser saves. It does not add
Firebase, shared account economy, online races or cross-device saves. This is the
same mode scope as the previous neutral GameDistribution candidate, not parity
with every online Riddle Quest mode. Its local coins are not paid currency.

The game itself performs no analytics, personalised targeting or additional
third-party service calls. The SDK owns its consent/advertising implementation.
Rewarded ads, display banners, purchases and direct Google advertising are absent;
no fabricated ad completion grants rewards. The current game has no reward-backed
optional feature requiring a rewarded API consumer. Browser and SDK audio states
are applied without autoplaying previously paused media.

## Assigned game ID

`platforms/web/gamedistribution/config.json` deliberately contains `gameId: null`.
Obtain the real game ID from the authenticated GameDistribution developer portal,
set it in this tracked public configuration and commit it before packaging. The
ID is a public game identifier, not an API credential; never put server secrets in
this file. The build embeds it as a meta value in the exact audited HTML. It is
not fetched at runtime or supplied through an unbound environment override.

With the ID absent, `pnpm build:gamedistribution` builds and audits an integration
candidate that displays the existing generic startup failure rather than loading
an unregistered SDK. It cannot be packaged as a release: the release command
fails explicitly before building or creating an immutable receipt. No sample,
random or third-party game ID is used.

## Build and release

```sh
pnpm build:gamedistribution
pnpm audit:gamedistribution-artifact
pnpm release:gamedistribution
```

The release command accepts only `deploy/gamedistribution`, requires the same
clean commit throughout packaging, validates the assigned ID, builds, audits the
exact emitted graph and bytes, creates an immutable ZIP and receipt, and checks
that ZIP entries match the audited runtime. The project uses a conservative
50 MB package budget; this is an internal limit, not a claim about the provider's
current maximum. Output lives in `platforms/web/gamedistribution/build/`:

- `dist/`: the actual SDK runtime and bundled content.
- `build-gamedistribution.zip` and `.manifest.json`: latest hash-bound handoff,
  created only after a real ID is configured.
- `.gamedistribution-release-receipts/`: retained immutable files and package lock.

The artifact audit binds the configured ID, 16-locale release content, target-owned
entry/SDK/consumer modules and all final file hashes. It rejects foreign provider
SDKs, Firebase, direct analytics/ads, browser push, server source/secrets, maps,
non-runtime files and unreviewed runtime URLs. The only additional network loader
in this game's own code is the official SDK. SDK-fetched advertising resources
are owned by the provider and are not copied into this archive.

After the account and game record exist, accept the actual commercial agreement,
upload the exact ZIP, observe the private hosted game, activate its SDK using the
provider's preview procedure, and request review. Record assigned ID, artifact
hash, uploaded build URL, SDK activation, browser/device checks and publication
separately. A local build or an SDK marker is not proof of advertising, review
approval or public availability. Do not substitute paid live ad impressions for
provider-supported integration validation.

## Validation on 30 November

The dedicated build passed platform-layout/source-boundary checks, content audit,
all-locale validation, TypeScript compilation, Vite compilation and its exact
artifact/dependency audit. The candidate contains 24 runtime files / approximately
1.90 MiB. No tests, browser harness, hosted acceptance or upload ran. The real
provider ID is still missing, so no release ZIP was produced. The source change
also retains default behavior for hosts that omit the optional natural-break hook.

## Official contract sources

- [Developer registration, mandatory SDK and review](https://gamedistribution.com/developers/)
- [Official SDK repository and CDN guidance](https://github.com/GameDistribution/GD-HTML5)
- [SDK implementation, events, placement and hosted activation](https://github.com/GameDistribution/GD-HTML5/wiki/SDK-Implementation)

The official implementation guide specifies player-input ad opportunities outside
gameplay and mandatory pause/mute/resume. It explicitly deprecates `showBanner()`;
this implementation uses `showAd()`.
