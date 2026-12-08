# Jest unavailable-Daily startup recovery — 8 December 2026

The owner reported a Jest launch stuck on “No daily challenge available at the
moment.” with a duplicate notice, Settings button and the decorative background.
The last independently verified live release was
`1.0.0-dev.20261130120040.d2ca060812b0.d5b8c9d7`, version
`01a22c54-e8d4-7747-9be0-25c00d2b237f`.

## Production diagnosis

Read-only Firestore metadata requests confirmed that both
`localizedRiddles/en/riddles/daily-2026-12-07` and
`localizedRiddles/en/riddles/daily-2026-12-08` were absent. The Daily endpoint
returns the reported message when the current dated document is missing.

Cloud Functions logs on 8 December at 09:03 UTC recorded the Daily scheduler's
OpenAI requests failing with HTTP 429, code `credit_balance_exhausted`. Generation
finished with English and Portuguese missing. The Daily endpoint then repeatedly
logged “No daily challenge document found.” around the reported 15:19 launch.
These observations identify missing generated content and exhausted provider
credits; they do not establish an identity or platform-routing failure.

Jest starts with Daily. Previously, only an authoritative `daily-completed`
outcome routed to Classic; a missing Daily retried indefinitely. The empty game
surface and host notice both displayed the same error.

## Repair scope

The client classifies the deployed endpoint's exact missing-content response as
`daily-unavailable`, only for a Daily response with no question. Before any board
has been accepted in the current account/locale, an unissued Daily request can
then load the player's authoritative Classic question through the existing
fallback. Existing request ownership, cancellation, deadlines, completion
routing and Classic recovery remain in effect. Network, authentication and
malformed-content failures retain their existing recovery behavior.

Daily is still attempted on the next launch. Unavailable Daily preload responses
are already evicted, so restoring content does not require another client change.
The repair does not fabricate a Daily completion or award, reset progress, or
replace an already issued question. New Daily generation remains blocked until
the OpenAI credit balance is restored and missing content is generated.
The owner explicitly selected “Finish Classic recovery for now”; billing and
Daily content generation are outside this release.

No backend, provider configuration, scheduler, platform capability or other
platform release is changed. The live backend includes newer provider integrations
and a separately deployed Daily difficulty fix that are absent from this main
checkout; a blanket backend deployment would not preserve them.

## Verification and release

The source repair and release dependency updates are committed on `main` at
`dc26c175026fd5f7526561a658f88bec77c32595`. The canonical `pnpm release:jest`
gate passed and uploaded one archive:

- Build: `1.0.0-dev.20261208153048.dc26c175026f.82ea5472`.
- Version: `01a25648-3588-7398-b841-1a50e9f2ad4f`.
- Accepted: 8 December 2026, 15:31:50.902 UTC.
- Archive: 2,598,157 bytes;
  SHA256 `f2ddb62da743608d37d8a471d9fa4ebe2354e2388a5d6b28b3342fcf5c0ef39b`.
- Refreshed official Developer Console at 15:32:06.026 UTC: this exact version
  displays **Active**, **Bundled · 4.1 MB**, and a View link, without Processing
  or Failed status. The previous version displays Inactive. This confirms
  processing completed and the requested automatic activation took effect.
- [Exact Jest version](https://jest.com/g/riddle-q?versionId=01a25648-3588-7398-b841-1a50e9f2ad4f).

Security audits report zero high/critical findings. Shared, Android, Reddit,
notification-manager and backend type checks, backend lint and Node 22
compatibility, target boundaries, locale/license checks, Jest/Facebook/Reddit
builds and artifact audits, and HTML validation passed. The final Jest artifact
contains 104 files, 4.05 MB total and 0.39 MB initial resources.

The fresh checkout needed separate YouTube, Netflix and Yahoo builds to supply
the existing HTML validation gate; all three builds and artifact audits passed.
That preparation followed a second pre-upload stop for absent HTML inputs.
Neither stopped attempt transmitted an archive. The successful command's
internal preflights/rebuilds were one release and produced one accepted upload.

Unit tests, browser harnesses and hosted gameplay acceptance were not run under
the owner's current instructions. Console activation verifies deployment, not
on-device gameplay acceptance. No backend or other game artifact was deployed.

The first release attempt stopped before build/upload on dependency advisories.
The [dependency gate repair](../../common/security/evidence/jest-release-dependencies-2026-12-08.md)
preserves the existing audits and build-tool compatibility; no upload occurred
from that stopped attempt.
