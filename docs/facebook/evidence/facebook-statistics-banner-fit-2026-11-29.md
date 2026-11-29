# Statistics panel above the Facebook banner — 29 November 2026

The connected Android check of Production 29 found the bottom XP/level row in Profile → Statistics clipped behind the native banner. An upward swipe inside the modal did not reveal it. The close control remained reachable. This was a layout observation, separate from the external ADB activity that interrupted other phone checks.

The Facebook banner layout reduces its containing block by 60 CSS pixels. Statistics still sized its height against `100dvh`, which measures the full viewport. The fix changes only the Statistics modal's two height declarations to `height: min(760px, 100%)` and `max-height: 100%`, fitting the available parent area. Other modal rules, ad placement, gameplay, backend and provider configuration remain unchanged.

## Local evidence

An actual-component layout check reproduced the old overflow at 360×660: modal bottom **642**, available parent/banner boundary **600**. With the fix, the modal bottom was **582** and the XP/level row bottom **559.9**. Twelve banner/no-banner and resize cases passed across 360×660, 390×844, 844×390 and 1280×800, including a no-provider control and closing the modal.

The retained Facebook artifact/browser harness passed **1/1 in 41.196 seconds**. Its existing banner scenario now opens Profile → Statistics, checks all 14 cells, and verifies the final row and close control stay above the native banner at 360×660 and 390×844. The isolated fixture build passed the provider leakage and artifact audit with 421 runtime files, 4.48 MB total and 0.58 MB initial resources. This fixture build is not an upload candidate.

| Private evidence | SHA-256 |
| --- | --- |
| `/tmp/rq-facebook-statistics-artifact-browser-2026-11-29.log` | `4282db46306615e6c07f951fade1f73f486f2c822e30a201b820227e09f43efc` |
| `/tmp/rq-facebook-statistics-layout-check-2026-11-29.log` | `12ba0d659fb099c6452ae2305ec195e9645ca46e20009102626eced0a515dc84` |
| `/tmp/rq-facebook-statistics-fixed-en-2026-11-29.png` | `45bd8d9caa9ff0253ad77ac035a439411650e81eb0d66cbc7f92049525ad24dd` |

Production remains version 29 until a separate exact artifact is uploaded, accepted, tested and deliberately promoted. This local result does not establish an installed-host fix, ad delivery, review approval or public publication.
