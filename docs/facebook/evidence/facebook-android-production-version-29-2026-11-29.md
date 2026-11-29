# Facebook Production 29 — Android play and persistence

On 29 November 2026, the connected Samsung **SM-S901U**, Android **16 / API 36**, Facebook **588.0.0.42.55**, ran the Facebook **WEB** game through the ordinary [game link](https://fb.gg/play/1748953042991569). No version override, native game install or SDK injection was used.

The rendered Instant Games Debug **SDK Info** at **03:41:29.087879 UTC** showed version **29** and `/instant-bundle/2143220529953108/30115973488010814/index.html`. This matches the existing [Production receipt](facebook-production-version-29-2026-11-29.md), archive SHA-256 `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2`. The archive was not downloaded or uploaded again.

| Check | Observed outcome |
| --- | --- |
| Default launch | Began 03:40:14 UTC. Loading 100 was observed at 03:40:49, followed by preparation and Let's Play. No reload was used; startup duration/cause was not instrumented. |
| Existing progress | At 03:42:08.393172 UTC, Classic restored the BUTTON clue and 1,670 coins. |
| Normal touch play | Entered BUTTON using visible letter keys and Submit. NICE JOB appeared, followed by an acknowledged **+35 Coins** and **1,705** balance. |
| Next level | At 03:42:46.827653 UTC, Next Level reached the PRETZEL clue with 1,705 coins. |
| Save and normal Quit | In-game Settings remained scrollable and Quit was reachable. Quit was selected at 03:43:22; Facebook's main activity was confirmed at 03:43:35. |
| Fresh launch | The ordinary link reopened the game. At 03:44:09.573582 UTC, Let's Play restored **PRETZEL / 1,705 coins**, without reload. SDK Info was not reopened on this second launch. |
| Banner and layout | A native banner was visible during preparation. No ad CTA was clicked. Settings scrolling and its reachable Quit control were observed; banner appearance specifically inside Settings was not established. |

During final second-session cleanup, the foreground unexpectedly changed to a **Google Assistant** activity after the Settings tap/vertical swipe. Input stopped immediately to preserve possible manual activity. The cause was not established. The second game session may remain open behind it; final Quit and restoration of the prior phone activity are not claimed. Raw owned UI XML/screenshots were removed from the device and local temporary storage at **03:45:05 UTC**.

The [sanitized observations](facebook-android-production-version-29-2026-11-29.json) contain no account identifiers, signed URLs or raw device screenshots. This check establishes one ordinary new result and restoration for the authenticated owner. It does not establish public access, multi-device conflict handling, server-ledger correctness or a new background/resume result. No purchases, social sends, security changes, source edits, rebuilds or backend actions occurred.
