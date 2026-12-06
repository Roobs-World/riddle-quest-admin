# AirConsole native-break candidate — 6 December 2026

The owner-approved native break integration is built and sealed from
[`4cd050a77`](https://github.com/Roobs-World/riddle-quest-admin/commit/4cd050a776fdb1625553bb17a17bda6cc27e8822).
Final source/evidence head `fb9ae3423f7750835bbe515714a31081c0bf4eb1` is pushed
on `deploy/airconsole`. This replaces the earlier unpublished 4 December ZIP;
the old receipt remains historical.

The TV screen requests AirConsole's `showAd()` when a saved Classic/Daily result
is dismissed. Native callbacks preserve separate input, audio, visibility,
ownership and connection pause conditions. The implementation includes no
third-party ad SDK, Google fallback or rewarded grant. AirConsole describes
these as its native multiscreen/Hero promotion flow; actual delivery and earnings
have not been verified. [Official revenue guide](https://developers.airconsole.com/airconsole-hero-and-revenue).

The final release passed 29 target tests in two suites, target/test types,
boundary, build, content, locale and artifact checks. The tests run the real
target coordinator/runtime with a typed fake SDK; they do not execute a browser,
pair real phones or deliver promotions. All 28 ZIP entries passed CRC, manifest
hash and runtime comparisons. The earlier 71-test local baseline applies to the
old unchanged ZIP and is not added to the final test count.

| Sealed value | Result |
| --- | --- |
| Verified at | 2026-12-06 14:09:53 UTC |
| ZIP | 1,049,357 bytes / 28 files |
| ZIP SHA-256 | `b42bafb60bd94df0a9767d7c1904ee8fd384481be54fdd3cb0f2e585daf875a7` |
| Runtime | 2,041,782 bytes |
| Manifest SHA-256 | `229f4b6a598a1449b20085613d85ca7b38e3cc649935c8877bfc4d683b3d8c74` |

The [sanitized coordinator receipt](evidence/native-break-candidate-2026-12-06.json)
links the exact target evidence. Provider upload/version processing, actual
native shown/no-fill behavior, paired-phone input/audio/keyboard, fresh-player
cloud handling, real device compatibility, distribution choices and moderation
remain outstanding. No provider upload, public release or live ad serving is
claimed.

A later authorized native-preview attempt at 14:11–14:12 UTC reached the official simulator UI, but its game-load flow redirected to a failing provider HTTP route. The exact sealed game received zero local HTTP requests and no game DOM appeared; the local server was stopped at 14:12:56 UTC. This is a provider-preview access blocker before game loading, not evidence of a candidate defect or native acceptance. No tunnel, upload bypass or browser security-warning dismissal was used.
