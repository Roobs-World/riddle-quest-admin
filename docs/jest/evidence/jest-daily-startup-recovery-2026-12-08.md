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

Source repair is prepared on `main`. The canonical Jest release gate will build
and audit the artifact before its single upload and requested activation. Final
provider processing and activation evidence will be recorded here after release.
Unit tests, browser harnesses and hosted gameplay acceptance are not run under
the owner's current instructions.

The first release attempt stopped before build/upload on dependency advisories.
The [dependency gate repair](../../common/security/evidence/jest-release-dependencies-2026-12-08.md)
preserves the existing audits and build-tool compatibility; no upload occurred
from that stopped attempt.
