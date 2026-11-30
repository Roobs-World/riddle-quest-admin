# Standalone public release — 30 November 2026

Riddle Quest is publicly available at
[riddle-quest-web.vercel.app](https://riddle-quest-web.vercel.app/).
Vercel deployment `dpl_B8b6YjZpTKiyik4SjN5x7RMKdsHF` reports READY,
production, with that public alias. The new dedicated project is
`prj_ZggaCuw9CC8oVmhpUdHVm1YVsjvu`; no existing portfolio or backend deployment
was changed by this operation.

The release uploaded only the 25 files extracted from the audited immutable ZIP,
using Vercel's file-digest API. No source build, dependency install, server code,
environment values or other platform artifact was uploaded. All 25 anonymous
HTTPS responses returned 200 and matched their candidate SHA-256 values at
`2026-11-30T01:37:18.769976+00:00`, totalling 1,991,272 bytes.

- Source: `0a64e94000a612fabade1222b3f23e1102dc78f9`.
- Candidate: `a09867ab9a23043611fe163da3421c29075241fba319f22475037be00eb86ea4`.
- ZIP: `2e334c79e543231d82768a11f05d468ee5ba4687247fc0296ceccc3e8c9b5265`.
- [Provider READY readback](evidence/vercel-ready-2026-11-30.json).
- [Every public file and its verified digest](evidence/vercel-public-bytes-2026-11-30.json).
- [Exact upload inventory](evidence/vercel-upload-plan-2026-11-30.json).

The current edition has classic/daily solo play, browser-local saves and 16
languages. It does not provide accounts, cloud saves, multiplayer or purchases.
Google advertising is disabled: the emitted runtime excludes the Google loader,
ad API and consent runtime. Source integration is available for later verified
AdSense/H5 approval and reviewed consent configuration; neither approval nor
live ad serving is claimed.

This observation establishes public availability and exact artifact identity.
It is not a browser gameplay run, physical-device check or enabled-ad acceptance.
No test suite or browser harness ran for deployment. Retain the candidate and
verify hosted gameplay before claiming those additional checks.
