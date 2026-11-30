# itch.io public release — 30 November 2026

Riddle Quest is published at **https://roobsworld.itch.io/riddle-quest** under the `roobsworld` account, project **5479960**. The editor's Public setting was saved and the game page displayed **PUBLISHED**. A separate request without cookies returned HTTP 200 with the game title and Run game control.

## Source and upload

- Branch: `itch-release`, created from `kongregate-release` at `43a52bad0472439fd2544b74c77b0de795172717`.
- Built source: `b43d3d8e1926b139240ce4c2fc4cd25ad7913a94`.
- Command: `pnpm release:itch`, one build from clean source.
- Archive: `platforms/web/itch/build/build-itch.zip`, **1,026,428 bytes**, **23 runtime files**, 1.89 MiB extracted.
- SHA-256: `cb2d58f3dabfa3d7612d8afceafd596b0d95cb52a923875e82d5bfbe8597d9a8`.
- Runtime: https://html-classic.itch.zone/html/20947080/index.html
- [Archive manifest](evidence/archive-manifest-2026-11-30.json) and [public/hosted-file verification](evidence/public-release-2026-11-30.json).

The first upload was rejected because the account email was unverified. The owner opened a signed-in Chrome session; the existing email was verified through the current itch.io email link. Retrying the same archive succeeded. It was marked playable in the browser and the hosted game finished processing before publication.

All 22 non-entry files match the archive SHA-256 values exactly. itch.io appends its standard `https://static.itch.io/htmlgame.js` script to `index.html`; verification confirmed the original entry bytes plus only that exact suffix. The archive itself contains no provider SDK, analytics, ads, purchases, native modules or backend code. It contains complete content for all 16 supported locales and 180 Classic riddles per locale.

## Validation

- Full unit suite: **12 suites, 111 tests passed**. The focused itch adapter suite also passed **7 tests** before the full run.
- TypeScript, content, locale, source ownership, import boundaries, emitted dependency graph, artifact limits, ZIP membership and archived-entry hashes all passed.
- Local Firefox: Classic ROME solved using keyboard correction (ROMX, Backspace, E, Enter), saved 365 coins and one win; reload restored Classic 2/180.
- Hint on NILE deducted 25 coins and revealed a locked N. On-screen controls completed the answer. Forced storage write failure showed Retry, disabled Continue and retained the earlier save (340 coins, one win). Restoring storage and Retry committed once (365 coins, two wins).
- Reduced motion saved and survived reload. Daily SAKOKU completed using on-screen controls, resulting in three total wins, one Daily completion and 505 coins after the earlier hint use.
- Desktop local viewport 1000×674 and embedded 375×700 layouts had no document overflow. The 375×700 frame showed the complete puzzle, keyboard and actions. [Small-frame capture](evidence/local-mobile-2026-11-30.png).
- Hosted Chrome iframe: Classic ROME produced 365 coins; the next NILE round survived page reload with that balance. NILE completed to 390 coins. Daily SAKOKU then completed to 530 coins. Reload after publication restored Classic 3/180 and Daily complete.
- Hosted console inspection after the initial Classic launch returned no error or warning entries. Local error/rejection monitoring during the forced-save failure returned no unhandled errors.

Visibility/focus/page lifecycle behavior is covered by the adapter unit tests. The physical Android device was not used for this itch release; small-screen acceptance was performed in a browser iframe. A local browser fixture and unit checks are distinguished from the hosted gameplay results above.

## Listing

HTML game, Released, free access with **No payments**, Puzzle genre, word-game tag. Desktop embed 1000×760, Mobile friendly and Fullscreen button enabled, click-to-play retained. The description explains keyboard/touch input, browser-selected language and browser-local saves. The page includes the privacy link and AI Code/Text & Dialog disclosure.

The cover and three screenshots were captured from this exact hosted build. No separate generated illustration was added. Screenshots: [Classic](evidence/hosted-classic-2026-11-30.jpg), [Daily](evidence/hosted-daily-2026-11-30.jpg), [win](evidence/hosted-win-2026-11-30.jpg).

This document and listing wording corrections were committed after the build; they do not change the uploaded runtime. No GitHub Actions runner was enabled. No other platform deployment was changed.

## Public recheck during the all-destination rollout

At 08:23:36 UTC on 30 November 2026, an anonymous request again returned HTTP 200 for the existing public project with the title and Run game control. All 23 hosted files match the previously verified hosted digests, including the unchanged itch-modified entry point. [Fresh readback](evidence/public-recheck-2026-11-30.json) binds this observation to the same source and archive; no replacement upload or duplicate project was needed. This was a public byte/listing check, not a new gameplay or browser-harness run.
