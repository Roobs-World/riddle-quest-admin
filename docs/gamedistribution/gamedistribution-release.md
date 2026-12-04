# GameDistribution release

Updated 4 December 2026. The owner requested a dedicated `deploy/gamedistribution`
branch using GameDistribution's official APIs. This branch now contains an actual
SDK build, replacing the earlier copied neutral review archive. The developer account
is approved and private game record `82096` exists. This source unit prepares its
first real-ID upload; SDK activation, review submission and publication are not
claimed here. New registration uses the owner's requested email recorded in
the release tracker; do not create a duplicate account.

## API integration

The game loads the official SDK once from
`https://html5.api.gamedistribution.com/main.min.js`, after setting `GD_OPTIONS` and
before game interaction. It handles `SDK_READY`, `SDK_ERROR`, `SDK_GAME_PAUSE`,
`SDK_GAME_START` and ad errors. `gdsdk.showAd()` is called from the player's completed win-result Next action
before the next riddle, never automatically on a timer or in the middle of a round. The SDK controls actual ad delivery and frequency.

A shared optional natural-break callback suspends the selected transition until
the host settles it; double clicks are coalesced and retired React sessions cannot
resume old transitions. The SDK port pauses game interaction and mutes
its audio during a request/ad, resumes only when appropriate, and also preserves
browser-hidden pauses. A blocked or unavailable advertising SDK leaves the game
playable with no reward or ad-delivery claim. A request without an ad-start event
has a bounded 12-second wait; an active ad waits for the SDK completion/error.

GameDistribution does not expose the game's canonical identity, multiplayer or
cloud save through this documented SDK. This target retains the existing
self-contained classic/daily experience, 180 classic riddles in 16 languages,
local progression, achievements and target-scoped browser saves. It does not add
Firebase, shared account economy, online races or cross-device saves. This is the
full shared local-game presentation with Classic and Daily, without the online
Riddle Quest modes. Its local coins are not paid currency.

The game itself performs no analytics, personalised targeting or additional
third-party service calls. The SDK owns its consent/advertising implementation.
Rewarded ads, display banners, purchases and direct Google advertising are absent;
no fabricated ad completion grants rewards. The current game has no reward-backed
optional feature requiring a rewarded API consumer. Browser and SDK audio states
are applied without autoplaying previously paused media.

## Assigned game ID

The authenticated developer portal's Upload tab supplied the exact SDK Game ID
`aca208d21b9d416dba4ad1e41af078c0` for private game record `82096` on 4 December 2026.
It is recorded in `platforms/web/gamedistribution/config.json`. This is a public
game identifier, not an API credential; never put server secrets in this file. The build embeds it as a meta value in the exact audited HTML. It is
not fetched at runtime or supplied through an unbound environment override.

If the ID is absent, `pnpm build:gamedistribution` builds and audits an integration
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
that ZIP entries and every extracted file hash match the audited runtime. The project uses a conservative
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

With the approved account and private game record in place, complete any actual commercial agreement,
upload the exact ZIP, observe the private hosted game, activate its SDK using the
provider's preview procedure, and request review. Record assigned ID, artifact
hash, uploaded build URL, SDK activation, browser/device checks and publication
separately. A local build or an SDK marker is not proof of advertising, review
approval or public availability. Do not substitute paid live ad impressions for
provider-supported integration validation.

## Validation and handoff on 4 December

The real-ID full-game build passed platform-layout/source-boundary checks, the
16-locale release-content audit, all-locale validation, TypeScript compilation,
Vite compilation and the exact artifact/dependency audit: 412 runtime files,
approximately 5.39 MiB. The release manifest binds the clean source commit,
configured game ID, archive digest and file hashes. No unit tests, browser
harnesses, hosted acceptance or SDK activation ran in this source/build unit.
The earlier 24-file/1.90 MiB engineering candidate predates the full-game upgrade
and must not be uploaded as the current release.

The shared full-game SDK host now carries pause into the existing input gate
while retaining session/authority identity. Failed save reads and invalid data
cannot silently reset progress. Target startup validates the save before gameplay
and provides the existing translated load-failure/retry screen; the successfully
read snapshot is retained for that session. Failed writes leave both the prior
cached save and committed completion state intact. Existing achievement callback
fields are preserved. These narrow corrections do not upload other platforms.

The SDK loader is HTTPS (`https://html5.api.gamedistribution.com/main.min.js`).
The portal's current supplied preview address is
`http://revision.gamedistribution.com/aca208d21b9d416dba4ad1e41af078c0/`; its preview
transport and SDK activation are provider/portal acceptance matters, not proof
from the source's HTTPS loader. The portal states a 500 MB ZIP limit and requires
`index.html` at the archive root; the packager retains its stricter internal
50 MB budget. Upload only the new sealed ZIP and observe the exact artifact in
the provider iframe before recording SDK verification, ad delivery or publication.

The game fills its host frame. The private listing starts at 800×600 / Desktop
Only; mobile optimization and mobile device acceptance have not been verified.
All 16 bundled locales are available: ar, de, en, es, fr, hi, id, it, ja, ko, nl,
pl, pt, ru, tr and vi. Saves remain browser-local, with no cross-window or
cross-device synchronization promise.

## Official contract sources

- [Developer registration, mandatory SDK and review](https://gamedistribution.com/developers/)
- [Official SDK repository and CDN guidance](https://github.com/GameDistribution/GD-HTML5)
- [SDK implementation, events, placement and hosted activation](https://github.com/GameDistribution/GD-HTML5/wiki/SDK-Implementation)

The official implementation guide specifies player-input ad opportunities outside
gameplay and mandatory pause/mute/resume. It explicitly deprecates `showBanner()`;
this implementation uses `showAd()`.
