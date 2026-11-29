# Testing 29 new progress and save acceptance — 29 November 2026

A new ordinary Classic win and its displayed balance survived normal Quit and a fresh exact-version Facebook WEB launch. Both sessions used Testing **29**, bundle **30115973488010814**, source `afa778b3e`, archive SHA-256 `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2`. The runtime path was independently observed in both sessions. See the [artifact acceptance](facebook-testing-version-29-2026-11-29.json) and [sanitized save observations](facebook-web-save-version-29-2026-11-29.json).

## Observed sequence

| UTC observation | Result |
| --- | --- |
| 01:39:26.724 | Fresh exact-version launch restored Classic, **1,610 coins**, and the male bird with eye-patterned feathers clue. No reload was needed. |
| Before 01:39:40.428 | Physical keys entered **PEACOCK**; the visible SUBMIT button produced **NICE JOB!**. The result dialog still displayed 1,610 coins and enabled Next Level. |
| 01:39:49.145 | Clicking Next Level advanced to the largest-eggs/long-legged bird clue with an empty board and **1,645 coins**, an observed increase of **35**. No alert was present. |
| 01:40:17.663 | In-game Settings → Quit game reached `/gaming/play/` with **zero game iframes**. The owned tab was closed before relaunch. |
| 01:40:36.902 | A newly created tab launched the same exact bundle and restored **1,645 coins**, the same next clue and an empty answer board. No alert or reload was needed. |
| 01:40:52.281 | The second normal in-game Quit again reached `/gaming/play/` with **zero game iframes**. The second owned tab was closed. |

Only normal game UI and physical key input changed progress. No SDK override, direct state edit, service call, social message, purchase or account deletion was used. The existing Chrome profile and all pre-existing tabs were preserved. This evidence accepts one new progress/balance persistence journey; it does not independently inspect a server receipt or attribute the 35-coin increase to a particular reward formula.

The earlier [exact-version host check](facebook-web-host-version-29-2026-11-29.md) already opened a temporary blank tab but observed the game document as `visible`. That ineffective visibility attempt was not repeated or simulated. Genuine hidden/resume and cross-device synchronization remain open.

The observation JSON is a sanitized transcription of direct CUA output rather than a provider-generated receipt. Firebase, its configuration and provider-server source remain unchanged. No Production promotion, publication or review submission occurred.
