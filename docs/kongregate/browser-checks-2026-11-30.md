# Kongregate checks — 30 November 2026

The owner explicitly authorized the previously requested Kongregate unit and browser checks. No additional permission is needed to continue those checks within this release task.

## Unit results

`pnpm test` passed on `kongregate-release` at `8ed369685949b966cfe64df8ab202f62e3a90757`: **12 suites, 110 tests, zero failures**. This includes six Kongregate cases covering restored statistic submissions, guest isolation, stale account sessions, unique replacement instance keys, invalid statistic values and provider-call failures. No application fix was required.

## Local browser results

Chrome exercised the existing production artifact through the [local SDK fixture](../../platforms/web/kongregate/tests/README.md). Its page clearly states that it is not Kongregate-hosted acceptance. Production assets were served unchanged, except for an injected SDK shim in the HTML response. No request went to Kongregate's API and no real player account was changed.

| Case | Observed result |
| --- | --- |
| Guest login action | The game called the fixture's native-login interface once. |
| Guest Classic win | `ROME` completed the first riddle; one win and 365 coins persisted. No guest statistics were submitted. |
| Guest reload | Classic resumed at 2/180 with the same saved balance and win. |
| Signed-in isolation | Alpha started separately with 300 coins and zero wins. Initial readiness submitted `initialized=1` and zero progress maxima. |
| Keyboard editing | `ROMX`, Backspace, `E` produced the correct answer. |
| Failed save | A forced storage-write error showed the retry notice, disabled Continue and left the persisted balance/progress unchanged. Statistics remained at four initial calls. |
| Save recovery | Restoring writes and selecting Retry committed the win once; statistic count became seven with maxima `(1,1,0)`. |
| Same-account rename | Alpha Renamed restored the existing save in a fresh game session and resubmitted maxima; no duplicate reward or save occurred. |
| Account switch | Beta started independently with 300 coins, while Alpha and guest saves remained intact. Returning to Alpha restored its own progression. |
| On-screen keyboard / Daily | The letter controls entered `SAKOKU`; the Daily win persisted 460 coins and a best streak of one, with Beta maxima `(1,0,1)`. |
| Failed load | A forced Alpha read error showed “Your progress could not be loaded.” No statistic call or save write occurred before Retry. Retry restored the existing progress and submitted the four readiness calls. |
| Narrow frame | At 375×700, the clue, answer input, on-screen keys, Submit, Hint and Skip fit the frame. DOM scroll/client dimensions matched at 375×700. |
| Hint economy | A hint deducted 25 coins, revealed a fixed letter and did not submit a win. Completing `NILE` then persisted the second Classic win and maxima `(2,2,0)`. |
| Reduced motion | Enabling Reduced motion in Progress persisted across an iframe reload. The reload resubmitted saved maxima without a new save or reward. |
| Wide frame | At 1000×760, DOM scroll/client dimensions matched at 1000×760. |
| Error observation | The fixture reported zero browser errors. The final console warning/error query returned no entries. |

One fixture-server process ended between cases. It was restarted, local test saves remained intact, and the load-failure case was then completed successfully. This was a fixture availability interruption, not a game save failure. Parent diagnostic counts reset between the two fixture sessions.

The attempted background-tab check did not produce an observable visibility transition through the automation surface. **Actual hidden-tab pause/resume is not marked passed.** It remains part of hosted acceptance. These checks also do not establish physical-device behavior, real SDK connection/login, or provider receipt of statistics.

## Artifact integrity and publication state

After browser checks, all **23 runtime files** still matched the immutable manifest. All fixture-served assets matched those same hashes; stripping only the documented SDK script insertion made the HTML response match as well. The upload ZIP remained unchanged:

`26e1bcac7fe0b39956c79358fdac4049cf2dc04d234ce8e7f6b7053d68aeebd7`

Its application source remains `e6b7aedb2224ac98c0f2b9e186e4fcfd82054d7b`; the later changes contain documentation, test support and stricter test-directory exclusion guards only. The guards now reject `tests/` as well as `test/` and `__tests__/` in both resolved modules and archive paths. All three source-directory rejection probes passed; TypeScript and the existing artifact audit passed again. No application rebuild or duplicate release package was necessary.

The signed-in [developer application](https://www.kongregate.com/en/developer/apply) still showed **Application Submitted**, awaiting review. No game upload, upload-agreement acceptance, game-review submission or public publication occurred. Continue the [release runbook](kongregate-release.md) after developer approval and verify the exact candidate on Kongregate before publication.
