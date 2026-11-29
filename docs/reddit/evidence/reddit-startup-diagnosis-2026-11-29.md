# Reddit hosted startup diagnosis — 29 November 2026

The accepted private version **0.0.1.25** reaches the normal Reddit game frame but displays **“Could not connect.”**. Its [deployment receipt](reddit-private-deployment-2026-11-29.md) proves installation and matching hosted bytes; it does not prove playable startup.

## Configuration and normal retry

- At **04:35:27.291 UTC**, the official Devvit API still reported the exact version 25 installation active, with the normalized `roobsworld.com` fetch request pending and the old Cloud Functions host denied.
- Two ordinary desktop Retry actions returned to the same friendly error. The first briefly displayed Loading 20%. No direct application API call, SDK injection, access bypass or phone input was used.
- A bounded 90-second official CLI log stream produced no application log entries. The Devvit connector had returned an error. Read-only source tracing confirmed the server had no application logger, so empty logs do not establish that a request never ran.
- The available browser network interface observed the outer Reddit page but did not expose the isolated game's `/api/*` requests. Request status and the failing stage remained unknown. Temporary network observation was disabled afterward.
- At **04:37:36.573 UTC**, the app setting was sandbox, the signing secret was present and marked secret, and its UTF-8 byte length met the server's minimum. No secret value or exact length was printed.
- At **04:42:51.884 UTC**, a read-only check of deployed `exchangeRedditIdentity` metadata identified signing-secret version 2. Its value exactly matched the current Devvit signing setting in memory. Neither value nor a secret hash was printed or persisted; no secret, function, configuration or permission changed. This rules out a mismatched identity signing secret, but does not prove a successful authenticated request or the bindings of other functions.

Reddit's [HTTP Fetch documentation](https://developers.reddit.com/docs/capabilities/server/http-fetch) requires allow-listed external server domains and submits domain requests during upload or playtest. The pending request remains a release prerequisite. The generic UI error alone does not prove that this is the failed layer.

## Diagnostic scope

The follow-up runtime change adds closed startup phase/stage/status diagnostics for session and storage failures. It keeps the existing visible localized error and response behavior. The existing error container exposes only those redacted diagnostic fields as data attributes, so normal browser observation can identify the failing stage when cross-origin network inspection is unavailable. It introduces no external logging service and does not report raw exceptions, request or response bodies, headers, credentials, player IDs or URLs.

Validation and any subsequent private deployment must be recorded against their own source revision and artifact. Version 25 remains the last accepted deployment until a later exact version is installed and verified.

## Focused validation

The browser diagnostics, bootstrap and redirect suites passed **72 tests across 3 suites**. The server diagnostics passed **5 tests**. Coverage includes redaction of adversarial errors and payloads, silence on successful/unrelated traffic, bounded repeated failures, unchanged responses when the logger fails, and actual request timeout with abort and exactly one Fetch call. Reddit server/client type checks and whitespace checks passed. The independent review required bounded per-phase logging and preservation of known safe protection/deadline errors; both were implemented.

The older isolated `RedditGatewayDeadline` suite failed to load its ESM transport fixture. Its unchanged dependency already contains `import.meta.env.DEV` at the baseline, and that test imports the host service without a transport mock. This is source-based evidence of an existing harness mismatch, not a baseline execution. The failure is retained in `/tmp/rq-reddit-startup-legacy-deadline-failure-2026-11-29.log`; no full-suite pass is claimed. The new actual-request timeout test passes independently.

Focused logs remain private at `/tmp/rq-reddit-startup-diagnostic-client-tests-2026-11-29.log`, `/tmp/rq-reddit-startup-diagnostic-server-tests-2026-11-29.log`, and `/tmp/rq-reddit-startup-diagnostic-types-2026-11-29.log`.
