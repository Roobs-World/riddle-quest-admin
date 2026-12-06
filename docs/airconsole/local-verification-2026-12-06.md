# AirConsole local verification — 6 December 2026

The owner authorized provider-required gameplay and device release checks on 6 December. This checkpoint executes local checks against the unchanged 4 December candidate; it does not establish AirConsole-hosted or real-device acceptance. The [dated evidence](evidence/local-verification-2026-12-06.json) records commands, tool versions, artifact identity and remaining gates.

**71 tests passed across seven suites.** The existing shared-game suites cover ordered answer input and locked hints, Classic progression, Daily date/streak rules, coin/hint/continue settlement, save failures and recovery, schema migration, paused mutation, locale copy and bundled-content loading. The new target-owned `airconsoleCloud.test.ts` adds 15 local simulations for:

- Blocking writes until the correct UID has loaded successfully, and requiring an explicit empty UID object before treating a save as empty.
- Preserving malformed or unresolved data, acknowledging only the intended owner's write, and rejecting overlapping writes.
- Rejecting late acknowledgements after ownership loss, disposal or a timeout; preventing an A→B→A handoff from reusing an ambiguous UID while allowing B to continue.
- Retiring a transport after an ambiguous SDK send failure, allowing recovery with a fresh API instance, and allowing a UID to return after fully completed operations.

These tests use a typed fake SDK and timer-only fake window. They do not reproduce provider cloud responses, network timing, phone pairing, native master selection or the SDK's real callback delivery. In particular, an omitted or null brand-new UID remains fail-closed until its actual response shape is observed in AirConsole.

Target TypeScript, the new test's TypeScript diagnostics, layout/target boundaries, 16-locale content and copy audits, and the existing emitted-artifact audit passed. The artifact audit emitted only a non-failing Node module-type warning. No implementation change was required. Root independently reviewed the new suite before this test/documentation unit was committed.

## Unchanged release identity

At **2026-12-06T13:58:27Z**, the ZIP's CRC, inventory and all 28 entry hashes matched its manifest and the existing runtime directory. All **79 tracked emitted source modules** matched sealed source `199da2d2a2a286b4e32e16596d76247c2714fc1d` byte for byte.

- ZIP: **1,048,849 bytes**, SHA-256 `61e9f0401766bcb0ba0672363c1aa0eea5b94195a0187688ee76f4a46c11bdf0`.
- Runtime: **28 files / 2,040,580 bytes**, root `screen.html` and `controller.html`.
- Manifest SHA-256: `b14a25c3b1ae66ae05f3581a864929826286305935ac725c42fbebb556abc3ab`.
- AirConsole SDK **1.11.0**; official Keyboard source commit `286dd190c2550975cf4fc68141a8153b5cbe4032`.

No build, archive modification, browser interaction, upload, provider submission, paid action or CI run occurred in this checkpoint. The historical 4 December receipt correctly continues to say that tests had not run at that time.

## Remaining release checks

The exact provider upload/version, fresh-player cloud load/write round trip, real paired-phone ownership and lifecycle, keyboard/CDN failure handling, independent screen/controller languages, 960×540 TV and 320×480 phone layouts, and old-browser/device compatibility remain unverified. Provider review and a public listing remain separate later steps.

The persisted preference schema contains reduced motion and guidance completion only; it does not save sound, music or language settings. Screen language is read from the screen SDK at startup. Preserving an unfinished puzzle is gameplay continuity rather than a saved language setting.

The owner subsequently authorized AirConsole's native ads on 6 December. This unchanged candidate still makes no ad requests; the required native break integration, its checks and a replacement seal belong to a separate release unit. Other platform advertising decisions are outside this checkpoint.
