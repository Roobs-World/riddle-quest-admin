# Facebook Android-hosted WEB acceptance — Testing 29

Verified on 29 November 2026 using a real Samsung SM-S901U running Android 16 / API 36 and Facebook 588.0.0.42.55. This is the Facebook WEB game inside the Facebook Android app; no native game was built or installed.

The rendered Instant Games Debug SDK Info panel identified bundle `30115973488010814`, version `29`, both before gameplay and after relaunch. Its runtime path was `/instant-bundle/2143220529953108/30115973488010814/index.html`. This matches source `afa778b3e` and archive SHA-256 `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2` in the [candidate receipt](facebook-testing-version-29-2026-11-29.json).

| Journey | Observed result |
| --- | --- |
| Desktop-to-phone restoration | Classic opened with 1645 coins and the OSTRICH clue, matching the latest [desktop save](facebook-web-save-version-29-2026-11-29.json). |
| Genuine phone background/return | Entered `O`, pressed Android Home, confirmed the launcher was foreground, and returned through Recents. The same game activity retained `O`, the clue and 1645 coins. |
| Normal touch gameplay | Completed `OSTRICH` using the visible keyboard and SUBMIT. The result showed `NICE JOB!` and `+25 Coins`. Next Level advanced to 1670 coins and the BUTTON clue. |
| Normal Quit and fresh launch | Settings / Quit game returned to Facebook's main activity. Opening the game again reconfirmed exact version 29 and restored 1670 coins and the BUTTON clue with an empty answer board. No reload was needed. |
| Portrait input and navigation | Letter keys, Submit, Next Level and scrollable Settings were usable. Quit remained reachable when a banner appeared. Follow our page and Join our group were visible; neither was invoked. |
| Cleanup | A final in-game Quit returned to Facebook's main activity. Preexisting unrelated applications and tasks were preserved. |

These are sanitized observations of normal device UI input and accessibility bounds, not a raw provider receipt or pixel-level screenshot review. The OS background transition was genuine; document visibility, SDK callback ordering and audio were not instrumented. No server ledger or conflicting multi-device writes were inspected. No social messages, purchases, ad clicks, SDK overrides, native installs or backend changes occurred during the game checks.

Exact timestamps and bounded observations are in the [JSON evidence](facebook-android-web-version-29-2026-11-29.json). Testing acceptance does not publish the game or submit review.
