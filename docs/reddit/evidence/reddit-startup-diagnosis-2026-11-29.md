# Reddit hosted startup diagnosis — 29 November 2026

The latest [private version 29 deployment](reddit-private-version-29-2026-11-29.md)
identifies the current failure as an outbound Devvit Fetch rejection with
`cause: domain-not-allowed`, before an HTTP response is received. The host's
approval request remains PENDING. Earlier observations below retain their
original versions and uncertainty; none establishes successful gameplay.

The observations below concern private version **0.0.1.26**: normal desktop and Android launches displayed **“Could not connect.”** Desktop diagnostics identified a session gateway HTTP 502 response. The exact-artifact evidence below proves deployment; playable startup and public publication remain incomplete. The earlier [version 25 deployment receipt](reddit-private-deployment-2026-11-29.md) is historical.

At **10:45 UTC**, [private version 27](reddit-private-version-27-2026-11-29.md) replaced version 26 in `r/riddle_quest_dev` and passed exact hosted-file verification. Its runtime bytes are identical. The new splash was observed, but gameplay was not retested; the startup failure remains unresolved.

## Follow-up diagnosis after version 27

The owner's request to fix the errors and release the game prompted a fresh
ordinary desktop launch. At **10:55:46.713 UTC**, the visible error reported
session / response-rejected / HTTP 502. The official server log at
**10:55:27.736 UTC** recorded `gateway-unavailable`. Domain approval was still
PENDING at **10:54:57.251 UTC**.

Source tracing found an ambiguity: both a Devvit Fetch exception and the
first-party proxy's failed upstream request can produce the same diagnostic.
A fixed-route POST with body `{}` and deliberately invalid, non-secret signature
`invalid` returned HTTP 401 `invalid-request` at **10:57:20.300 UTC**, taking
6,403 ms. This establishes that the proxy can reach the Firebase validator;
unlike the unsigned probe, it exercises the forwarding branch. The current
handler rejects this malformed envelope before nonce, quota or account writes.
It does not establish a successful signed session or rule out transient failure.

Closed server-only diagnostic metadata now distinguishes a local transport
failure from a received gateway response, with fetch/header/body/decode stage
and a bounded cause category. It is held in a WeakMap, absent from response
objects and serialized browser payloads, and reported only through the existing
rate-limited startup logger. It does not log raw exceptions, URLs, credentials,
headers, bodies or player identifiers, and changes no routing, response status,
timeout or retry behavior. Hosted results are recorded separately after upload.

The unrelated release validator's obsolete fifth-function requirement was also
corrected to the four current gateway exports. The profile-retention schedule
was intentionally removed on 16 October. Active function/rules records,
approval, role, device and artifact requirements remain enforced. Type checks,
syntax checks and tracker validation passed; no test suite was run in this
follow-up.

Private **0.0.1.28**, source `a73ece74dc3edef64d2d47b430aa780cf64c59e7`,
was installed and accepted by exact remote verification at
**11:03:41.232 UTC**. Candidate SHA-256:
`065c6863873df41b7676ab3a091bf943d62882fafad5adadec9c120cfb6a0dde`.
All 430 hosted client files and the updated server matched. The ordinary launch
still failed; the log at **11:02:53.064 UTC** now identified
`source: transport`, `stage: fetch`, `cause: unknown`. This rules out a received
proxy HTTP 502 for that attempt: Devvit's Fetch rejected before returning a
response. The next diagnostic refinement maps bounded exception text to closed
permission/domain/unsupported-option categories without retaining that text.
The accepted version 28 receipt remains in the private receipt directory;
its SHA-256 is `d48efed3485ee25d9fdfa44d909581e87b770594d5416709540cb8be4f014d62`.

## Deployment recheck at 10:17 UTC

The owner requested checking out or creating `reddit` and deploying to Reddit. The repository was already clean on `reddit`, tracking `origin/reddit`, at `6a039bacc`. Its changes since the deployed source `5ae9402767588feec7f461bc7be2fd871ad2fea3` were documentation only; the game runtime had not changed.

At **10:17:04.382 UTC**, the official Devvit client confirmed the same version **0.0.1.26**, READY/private, actively installed in `r/riddle_quest_dev`. The `roobsworld.com` fetch request was still **PENDING**, last updated **04:06:29.806 UTC**; the older Cloud Functions host remained denied. The [sanitized provider readback](reddit-deployment-recheck-2026-11-29.json) records this observation.

`pnpm --filter @riddle-quest/reddit-app check:hosted-gateway` passed: the existing route is reachable and rejects unsigned requests. This does not prove valid signed forwarding or fix the earlier hosted session failure. No new gameplay check, tests, build, upload, installation change, backend change or publication was performed. The existing private deployment already contains this branch's runtime; another identical upload would not establish approval or successful startup.

Reddit's [HTTP Fetch documentation](https://developers.reddit.com/docs/capabilities/server/http-fetch) confirms that configured domain requests enter review during upload or playtest. The request is already pending. Public release still requires the provider's domain decision and successful hosted acceptance; no review gate was bypassed.

## Earlier provider readback at 06:09 UTC

At **06:09:17.057 UTC**, a fresh read through the official Devvit client confirmed version 26 is still **READY / PRIVATE**, with the same active installation and provider version ID. The normalized `roobsworld.com` external-fetch request remains **PENDING**, last updated **04:06:29.806 UTC**. No newer version appeared in the ten newest results. The [sanitized readback](reddit-release-gate-audit-2026-11-29.json) retains the exact provider fields. No build, upload, installation change, startup retry or publication was performed by this check. Domain approval, successful hosted acceptance and the remaining public-release requirements are still outstanding.

## Earlier version 25 configuration and normal retry

- At **04:35:27.291 UTC**, the official Devvit API still reported the exact version 25 installation active, with the normalized `roobsworld.com` fetch request pending and the old Cloud Functions host denied.
- Two ordinary desktop Retry actions returned to the same friendly error. The first briefly displayed Loading 20%. No direct application API call, SDK injection, access bypass or phone input was used.
- A bounded 90-second official CLI log stream produced no application log entries. The Devvit connector had returned an error. Read-only source tracing confirmed the server had no application logger, so empty logs do not establish that a request never ran.
- The available browser network interface observed the outer Reddit page but did not expose the isolated game's `/api/*` requests. Request status and the failing stage remained unknown. Temporary network observation was disabled afterward.
- At **04:37:36.573 UTC**, the app setting was sandbox, the signing secret was present and marked secret, and its UTF-8 byte length met the server's minimum. No secret value or exact length was printed.
- At **04:42:51.884 UTC**, a read-only check of deployed `exchangeRedditIdentity` metadata identified signing-secret version 2. Its value exactly matched the current Devvit signing setting in memory. Neither value nor a secret hash was printed or persisted; no secret, function, configuration or permission changed. This rules out a mismatched identity signing secret, but does not prove a successful authenticated request or the bindings of other functions.

Reddit's [HTTP Fetch documentation](https://developers.reddit.com/docs/capabilities/server/http-fetch) requires allow-listed external server domains and submits domain requests during upload or playtest. The pending request remains a release prerequisite. The generic UI error alone does not prove that this is the failed layer.

## Diagnostic scope

The follow-up runtime change adds closed startup phase/stage/status diagnostics for session and storage failures. It keeps the existing visible localized error and response behavior. The existing error container exposes only those redacted diagnostic fields as data attributes, so normal browser observation can identify the failing stage when cross-origin network inspection is unavailable. It introduces no external logging service and does not report raw exceptions, request or response bodies, headers, credentials, player IDs or URLs.

Validation and the later private deployment are recorded against their own source revision and artifact below.

## Focused validation

The browser diagnostics, bootstrap and redirect suites passed **72 tests across 3 suites**. The server diagnostics passed **5 tests**. Coverage includes redaction of adversarial errors and payloads, silence on successful/unrelated traffic, bounded repeated failures, unchanged responses when the logger fails, and actual request timeout with abort and exactly one Fetch call. Reddit server/client type checks and whitespace checks passed. The independent review required bounded per-phase logging and preservation of known safe protection/deadline errors; both were implemented.

The older isolated `RedditGatewayDeadline` suite failed to load its ESM transport fixture. Its unchanged dependency already contains `import.meta.env.DEV` at the baseline, and that test imports the host service without a transport mock. This is source-based evidence of an existing harness mismatch, not a baseline execution. The failure is retained in `/tmp/rq-reddit-startup-legacy-deadline-failure-2026-11-29.log`; no full-suite pass is claimed. The new actual-request timeout test passes independently.

Focused logs remain private at `/tmp/rq-reddit-startup-diagnostic-client-tests-2026-11-29.log`, `/tmp/rq-reddit-startup-diagnostic-server-tests-2026-11-29.log`, and `/tmp/rq-reddit-startup-diagnostic-types-2026-11-29.log`.

## Private version 26

The private diagnostic version **0.0.1.26** uploaded successfully, reached READY, and was installed into `r/riddle_quest_dev`. It remains private. The guarded exact-artifact verifier accepted it at **04:59:27.746 UTC**, after confirming the active installation and comparing all 430 hosted client files and the server bundle.

| Binding | Value |
| --- | --- |
| Source | `5ae9402767588feec7f461bc7be2fd871ad2fea3` |
| ZIP SHA-256 | `89016ae5d9aebaf3b0963df3acb6fef8e10ed64ac6150c5f78d92f2e1b633eab` |
| ZIP size / entries | 3,289,039 bytes / 440 |
| Provider version ID | `6a0e60e4-23d0-4bb4-a0a7-ae001f8b9659` |
| Server SHA-256 | `50e6e5ffb68ea6ee497a569a492d8e2767fd6de0098a58af9e24d5191b951e00` |
| Client manifest SHA-256 | `18fdfb1accfdb477eeade87b43cf72ab845b48de83a8eb2f392e68222546154b` |
| Accepted receipt SHA-256 | `170eec6a723d5b263dc572eddf51f707e841b69b0eccf94a9d8001d7c844c889` |

At **04:58:24.495 UTC**, a fresh normal [canonical Reddit post](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/) showed `/splash.html` on `https://riddle-quest-jkd778-0-0-1-26-webview.devvit.net`. Play opened the ordinary `/game.html` frame and retained the translated friendly error. At **04:58:38.722 UTC**, the error container's redacted attributes reported **phase `session`, stage `response-rejected`, status `502`**. The official CLI server log independently recorded **`rq-reddit-startup`, `runtime: server`, `phase: session`, `status: 502`, `category: gateway-unavailable`** at **04:58:27.144 UTC**.

This establishes a failed session gateway response, successfully decoded by the browser. It does not establish a successful account, playable startup, save, public publication, or the precise cause of the external gateway failure. The pending external-domain approval is a required unresolved condition and a plausible cause; the generic transport category alone cannot prove causation. No fallback hostname, request protection bypass, Firebase deployment, credential rotation or public publication was used.

The retained `transport-verified-0.0.1.26.json` and `host-observation-0.0.1.26.json` live under `platforms/web/reddit/build/.reddit-release-receipts/`. Upload, install, exact remote verification and bounded provider-log outputs remain under `/tmp/rq-reddit-*-0.0.1.26-2026-11-29.log`. The earlier version 25 receipts remain intact.

## Physical Android Chrome follow-up

At **05:11:36 UTC**, Android Chrome on the Samsung Galaxy S22 (Android 16/API 36) used its existing session to open the private [canonical post](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/). Inline Play was visible. One ordinary Play action expanded the game host and displayed **“Could not connect.”** with Retry. No Retry was selected. No request payloads, SDK state, account settings or credentials were inspected or changed.

Version **0.0.1.26** is attributed to the accepted installation receipt above, built from `5ae9402767588feec7f461bc7be2fd871ad2fea3`; the phone screen did not expose a runtime version or origin. This phone observation corroborates the visible startup failure but does not independently establish HTTP status or its cause. Gameplay, save, background/resume and native sharing remain untested on this surface. The separate installed native Reddit app remains signed out and cannot access the private post; no login was started. Physical iOS was unavailable.

Host Close returned to the post. At **05:12:29 UTC**, only the test-owned Reddit Chrome tab was closed and Android Home was confirmed. Owned raw captures were removed; unrelated apps/tabs were preserved. A sanitized crop excluding the provider profile and system headers remains private at `/tmp/rq-reddit26-android-chrome-startup-sanitized-2026-11-29.png`, SHA-256 `5012799d3877a05050682ffb30ced83e742f56ff7054076f66f22c23aac306f3`. No public-release or mobile-gameplay pass is claimed.
