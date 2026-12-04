# AirConsole preparation — 4 December 2026

At **18:14:56 UTC**, the root coordinator created and read back the private [AirConsole developer record](https://www.airconsole.com/developers?id=com.roobsworld.riddlequest) for **com.roobsworld.riddlequest**. The console displayed Riddle Quest, author Roobs World Limited, website https://roobsworld.com, the owner's administrator access, and provisional minimum/maximum players **1–1**. The chosen category was **Cooperative Games** because no puzzle category was available in the observed form.

The saved description was: “Solve riddles on the big screen with your phone as the controller. Play Classic stages or the Daily challenge, earn coins and use hints.” The successful creation URL and the Your Games entry establish a metadata record, not an uploaded game, review submission or public launch. No new terms acceptance occurred in that action.

Artwork remains a console gate: the observed square cover requirement is PNG/JPEG, at least 512×512 and below 1 MB; the actual game screenshot requirement is 16:9, at least 1280×720 and below 5 MB. A generic promotional cover is not gameplay screenshot evidence. No art or build upload is claimed here.

The [dedicated candidate](airconsole-release.md) integrates the official API and Keyboard with the canonical shared Classic/Daily game. Its typed control registry, controller ownership, cloud persistence and lifecycle were reviewed statically before final packaging. The final source revision and exact artifact are recorded in the generated release manifest and the adjacent sealed-artifact evidence when packaging completes. No game tests or browser harnesses were requested or run.

## Sealed candidate

The final build from source `199da2d2a2a286b4e32e16596d76247c2714fc1d` contains **28 runtime files / 2,040,580 bytes**. The ZIP is **1,048,849 bytes**, SHA-256 `61e9f0401766bcb0ba0672363c1aa0eea5b94195a0187688ee76f4a46c11bdf0`; its manifest SHA-256 is `b14a25c3b1ae66ae05f3581a864929826286305935ac725c42fbebb556abc3ab`.

Target TypeScript, platform layout/boundaries, full content, locale and emitted artifact audits passed. Packaging independently compared every extracted ZIP file with its audited SHA-256. Separate source reviewers found no remaining concrete blocker in the reviewed cloud transport, controller/lifecycle admission and phone UI paths after corrections. The Chrome 66-targeted build excludes the identified newer project runtime API calls; actual old-browser acceptance remains unverified.

[Sealed artifact and review evidence](evidence/sealed-candidate-2026-12-04.json) preserves the generated manifest. Fresh-player cloud responses, native paired-phone behavior, viewport compatibility, required ad/distribution choices, provider upload/review and publication remain outstanding. No tests, browser harnesses, native gameplay, upload or CI runs were performed for this candidate.

The final source preserves the existing remote branch history and its earlier shared/Playgama changes. A fresh AirConsole build after that merge supersedes the earlier unpublished package; the evidence records both identities.
