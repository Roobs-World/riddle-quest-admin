# GameSnacks SDK contract

Checked against Google's official documentation on 2026-11-30. Source owner: `platforms/web/gamesnacks/src`; artifact audit: `node platforms/web/gamesnacks/scripts/audit-gamesnacks-artifact.mjs`.

| Official API | Actual game consumer |
| --- | --- |
| `game.firstFrameReady()` | Shared boot after the initial visible loading frame; adapter reports once per page. |
| `game.ready()` | Shared ready session after saved progress/content initialization; adapter deduplicates resume/remount calls. |
| `game.onPause/onResume` | Provider-only lifecycle forwarded synchronously into the authority, input lock, presentation and save checkpoint. Subscription cleanup removes React listeners without accumulating SDK callbacks. |
| `audio.isEnabled`, `audio.subscribe` | Initial mute preference and subsequent changes. The adapter supports the documented method and the boolean form used in Google's own example. Platform pause and displayed ads mute the game; host audio preference is preserved. |
| `storage.getItem/setItem` | Existing versioned save key `riddle-quest-save-v1`, successful load before writes, exact save-gate commits and recovery. Rejects payloads at or above 3 MiB; there is no browser-storage fallback. |
| `score.update(totalWins)` | Newly won classic or daily rounds, only after the exact save succeeds. Metric is cumulative solved riddles from committed progression; skipped/failed rounds do not increase it. |
| `game.levelComplete(level)` | Committed victories: one-based completed classic index, or `0` for unordered daily puzzles. No completion event for a skip. |
| `game.gameOver()` | Committed failures and explicit skipped riddles, both of which end a round without solving it. |
| `ad.break({type: "browse", ...})` | The player's Continue to menu action on saved results. A single pending placement holds the transition; `beforeAd` synchronously pauses/mutes, and the final `adBreakDone` resumes only if the host is also resumed. No-fill/error/capped results finish normally. No timeout invents a completion while an ad might still be showing. |

`main.tsx` supplies the adapter's completion and result-dismiss consumers to the shared game. The shared callbacks remain optional for all other platforms. Completion reporting is deduplicated per result and suppressed while save failure, a pending write, gameplay work or a platform pause remains. Optional reporting failures cannot roll back saved progress.

GameSnacks injects the SDK. No remote SDK/ad script, account collection, direct network API, third-party analytics, browser visibility handler, external sharing, purchases, browser notifications or other provider runtime enters the bundle. Ads are entirely provider managed. The game never interprets a placement callback as a reward; rewarded ads are not implemented because the local authority has no provider-verified reward grant flow.

The audit checks emitted SDK call sites, the actual module graph and its shared game consumer, isolated runtime dependencies, full content, exact inventory hashes, portable relative resources, metadata/image accuracy and archive size. These are static/build proofs, not proof of hosted SDK behavior. The engine and marketing limitations in the [release guide](README.md) remain blockers.

Official references: [SDK](https://developers.google.com/gamesnacks/developer/sdk), [game](https://developers.google.com/gamesnacks/developer/sdk/game), [completion](https://developers.google.com/gamesnacks/developer/sdk/game/levelcomplete), [game over](https://developers.google.com/gamesnacks/developer/sdk/game/gameover), [audio](https://developers.google.com/gamesnacks/developer/sdk/audio/isenabled), [score](https://developers.google.com/gamesnacks/developer/sdk/score/update), [ad breaks](https://developers.google.com/gamesnacks/developer/sdk/ad/break), [placement callback ordering](https://developers.google.com/ad-placement/apis/adbreak).
