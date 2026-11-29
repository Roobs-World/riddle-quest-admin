# Reddit private deployment — 29 November 2026

This records version 25. The later [version 26 diagnostic deployment](reddit-startup-diagnosis-2026-11-29.md#private-version-26) replaced it in the test community and completed exact-artifact acceptance at 04:59:27.746 UTC. The observations below retain their original scope and times.

Version **0.0.1.25** was uploaded as a private Devvit version, reached provider **READY**, and was installed in `r/riddle_quest_dev`. The normal Reddit post now serves that version. Exact-artifact verification completed and the release journal recorded **accepted** at **04:32:57.645 UTC**. This is a private deployment, not a public release or a successful authenticated gameplay check. Desktop startup returned **“Could not connect.”**; the physical Android check stopped at private-community access.

## Candidate and installation

| Field | Observed value |
| --- | --- |
| Source commit | `dfd5f4d02b9a3c6edf2a79843e51d142b84c2090` |
| Immutable ZIP SHA-256 | `ed804c28e4e6d59dfd2dfe282495acf86c5e6af933b8263ede6c1b1bc2974aa6` |
| ZIP size / entries | 3,287,539 bytes / 440 entries |
| App ID | `a32c1ac0-5a9b-4b75-aeaa-ba7443faecb3` |
| Version / provider version ID | `0.0.1.25` / `9cee3147-b91d-498a-ae6f-44dd69bce3d7` |
| Provider state / visibility | READY / private |
| Installation | Official CLI reported successful installation of `0.0.1.25` in `r/riddle_quest_dev`; a separate CLI readback listed that version. |
| Existing canonical post | [Play Riddle Quest](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/) (`t3_1wita80`) |
| Observed installed frame origin | `https://riddle-quest-jkd778-0-0-1-25-webview.devvit.net` |
| Client manifest SHA-256 | `8f11c5e2901fe2b11d778a3307b5b79c69197e1ce138a9a821007c7e5021656d` |
| Server bundle SHA-256 | `efee15d9f70914611501ed21e16c01812e6a7597a5ff102d3aa74bc124ac71b4` |

The release operator compared all **430 hosted client files** and the provider server bundle with the immutable candidate: their bytes matched. The initial private `hosted-byte-proof-0.0.1.25.json` at **04:13:49.300 UTC** retained an unresolved origin-binding label. That preliminary comparison is superseded by the accepted private `platforms/web/reddit/build/.reddit-release-receipts/transport-verified-0.0.1.25.json`, SHA-256 `0bbdcf488711e73424e34bfa48826e7b38d6acc353bdb6c34c89277d4c872a17`.

The corrected verifier repeated all hosted-byte comparisons, checked the exact provider server bundle and asset inventory, and confirmed the installation was active with the exact app/version IDs at **04:32:54.960 UTC**. The origin binding is explicitly `observed-canonical-post-after-exact-install`: fresh normal browser observation at **04:30:54.249 UTC** showed `/game.html` on the version 25 origin in the canonical post, whose earlier frame had served version 23 on the same instance hostname. The retained observation has SHA-256 `a867f6f868f3fc855d670374f37558ceaa79eab2a75d66fe8e43f6a05d7157e7`. This is recorded browser provenance, not a claimed formal SDK origin-builder contract. The provider's media UUID is supplemental evidence that candidate content exists for the app; it is not equated with the exact-version bundle's app/path asset identifier.

All **32 focused release-tool tests** passed, and an independent read-only review found no blocking issue. The verifier performed provider reads and wrote local evidence only; it did not rebuild, upload, install another version, or publish. The test log `/tmp/rq-reddit-version-25-verifier-tests-2026-11-29.log` has SHA-256 `c9e77730b856e0e7c43fe16a7e87dc980e7b67c0129ace262b445de4aaae4bf7`.

Normal browser observation showed the post's inline `/splash.html` frame on the version 25 origin, and a direct read of the frame's `location.origin` returned that origin. The optional `devvit.context.appSlug`, `appName`, and `appVersion` fields were undefined through the available browser interface. No identity, token, frame hash or `window.name` fields were inspected.

## Actual-host observations

**Desktop Chrome:** the authenticated owner opened the existing private post and selected its normal **Play** button. Reddit expanded `/game.html` on the same version 25 origin. The game displayed its heading, **“Could not connect.”**, and **Retry**. The app-owner device simulator was in Mobile preview mode. There was no raw validation schema or stack trace in the visible error. The check stopped at this failure: Retry, solo play, save/return, native sharing, purchases and multiplayer were not exercised on the hosted version.

No request status was captured. The browser's available warning/error log returned no entries, and its read-only frame interface did not expose resource timing. The visible error therefore does **not** establish HTTP 502, HTTP 503, a missing secret, or denial of the requested fetch domain. Server diagnosis remains separate. No SDK mocks, patches, direct API calls or access bypasses were used for the hosted check.

**Physical Android:** on a Samsung Galaxy S22 running Android 16/API 36, the installed Reddit app opened the canonical post at **04:14:28 UTC** and displayed **“Oops — This post appears to be private.”** No Play control or game frame loaded. At **04:24–04:25 UTC**, follow-up inspection confirmed Reddit was signed out; an account with access to the private community must sign in before this test can continue. This was an access failure before game load, not evidence of a game or backend defect. The phone did not independently display the runtime version. Touch gameplay, save/relaunch, background/resume and native share cancellation remain untested on the actual Reddit app. No account or security changes were made by this check.

**Physical iOS:** no device was available; no iOS acceptance is claimed.

## Configuration and approval boundaries

- Developer Settings contains a **pending** fetch request normalized to `roobsworld.com`. The source still uses the single configured host `www.roobsworld.com`; the normalized request is not proof of approval for those calls. Browser traffic remains same-origin `/api/*` and only the Devvit server calls the gateway.
- Sandbox configuration and the server signing-secret setting were observed present. Their presence does not prove a valid signed backend round trip. Secret values are deliberately excluded from this report.
- Payments displayed **Not eligible** and remain off. No purchase or payment-provider approval is claimed. The Reddit artifact has no publisher ads; see the [SDK integration inventory](../reddit-api-integration-2026-11-29.md).
- The [gateway routing check](reddit-gateway-routing-2026-11-29.md) established that all four unsigned gateway requests return HTTP 401 `signature-required` without a redirect. That is routing and rejection evidence, not authenticated gameplay acceptance.
- Private upload/install does not establish app review approval, public publication, access for nonmembers, or successful game-account provisioning. Firebase code, configuration and provider server modules remain preserved.

## Local checks and runtime equivalence

The focused native/entry/transport regression run passed **100 tests in 5 suites**. The final immutable-candidate HTTPS browser harness passed **1 test in 22.843 seconds**, covering the implemented native controls, explicit incoming-share acceptance, localized labels, protected transport and retained shared game flows with controlled host/backend fixtures. The screenshots were inspected for the previously corrected raw-schema overlay, stale translated header and modal/header overlap. These are local harness results, not live Reddit gameplay results.

That browser run used the earlier clean `a3840a7fb` candidate. The release operator subsequently proved all 430 client files, the server bundle and Devvit configuration byte-identical in the source `dfd5f4d02` candidate used for version 25. The ZIP hash changed with release metadata; this is an explicit runtime-equivalence argument, not a claim that the version 25 ZIP was used directly in that browser run. No additional browser run or build was performed while writing this report.

| Retained private log | SHA-256 |
| --- | --- |
| `/tmp/rq-reddit-native-tests-2026-11-29.log` | `8c2f40d0d3cf858c561883662a97b48acc15224910e7f93471a7c39383026d38` |
| `/tmp/rq-reddit-candidate-browser-2026-11-29.log` | `93e6d8648d60d37a54dbb80c2092d1a6f7dd72c7fc47ceb97d206b820c8adfbf` |
| `/tmp/rq-reddit-install-0.0.1.25-2026-11-29.log` | `d5d63592d3f8706b01a1b82cf6b7e51927293e8529d05d31bc0bdf7c12bb9c14` |
| `/tmp/rq-reddit-install-readback-0.0.1.25-2026-11-29.log` | `f54e5e1844de92794b8694b5e31fbb2d9198b41f0b458fb86ca02d5256de463b` |

## Remaining work

1. Determine the hosted startup failure from normal provider/server diagnostics; complete any required Reddit fetch approval, then repeat normal desktop startup and save/return acceptance.
2. Sign into the physical phone's Reddit app with an account that can access the private test community, then verify actual touch, save/relaunch and background/resume behavior. Arrange a physical iOS check before claiming iOS coverage.
3. Complete Reddit's separate review/publication requirements before describing the game as publicly available. Keep payments off while eligibility is absent.

This report omits credentials, request/response payloads, player records and signed URL queries. The [operations guide](../reddit-games-operations.md) owns the release procedure; this document records the bounded observations above.
