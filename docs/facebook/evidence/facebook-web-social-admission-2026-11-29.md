# Facebook web social admission and explicit invitations — 29 November 2026

The submission target is Facebook Instant Games in the **WEB** host. This correction addresses two reachable social-flow defects found while auditing the retained SDK integrations. It does not add a new SDK entry point or claim completion of every prerequisite or native acceptance journey.

## Behavior and ownership

- Closing a multiplayer surface, changing its tab, or retiring its account/language/provider lifetime prevents an unadmitted chooser or matcher from opening after asynchronous preparation. Reselecting the current tab keeps the active attempt.
- Optional cancellation signals now pass through the shared presentation, race analytics wrapper, context coordinator and Facebook bootstrap. The adapter checks before native admission, including after banner preparation and matching eligibility. An already-admitted SDK promise retains dialog ownership and the coordinator reconciles the actual context. No timer or caller cancellation pretends that native UI has closed.
- A successful private selection transfers ownership to its returned race transport. Closing the intro after that transfer must not invalidate the private game.
- Selected-context invitations use `shareChallengeMode: "direct"`. Joining the private lobby exposes the existing translated **Challenge a friend** button; only a separate player click can call `FBInstant.updateAsync`. Native invitation-dialog behavior for other transports is preserved.

The smaller additive signal contract was chosen over creating per-surface social capabilities: the existing account-wide coordinator must keep owning native-context reconciliation when transient UI retires. Direct-delivery metadata belongs to the target transport, so shared UI does not import or guess Facebook SDK behavior. Existing translated labels are reused.

## Reproduced failures

1. The real bootstrap/coordinator path called chooser and matching APIs after caller cancellation while a banner guard waited: two regression failures before the adapter correction.
2. The actual built Facebook entry still opened the private chooser after its intro closed: the analytics wrapper discarded the new signal. A wrapped-capability test and a built-entry test both failed before forwarding was corrected.
3. The existing private-context browser journey observed one `updateAsync` immediately after joining, before its explicit Share click. The automatic invitation effect treated direct posting as a native dialog. The original zero-post assertion was retained.

The broader run subsequently reached private-lobby cleanup and exposed a fixture ownership mismatch: its join route belonged to the private journey while the retirement route still asserted the earlier public journey's request ID. The private journey now validates retirement against its own captured join and the same expected account. No application assertion was weakened.

## Verification

- Four focused suites passed **76 tests in 0.332 seconds**: bootstrap, contexts, context challenges and race analytics. These cover guarded cancellation, deferred eligibility, admitted settlement/reconciliation, signal forwarding and ownership transfer.
- The focused built-entry browser regression passed **one test in 7.399 seconds**. It exercises matching cancellation after close/tab change, successful matching after reentry, same-tab preservation, private chooser cancellation before asynchronous banner preparation settles, and reconciliation without a private seat after an admitted chooser completes on a retired surface.
- The full integrated web regression, including the existing private-context journey, passed **one test in 39.394 seconds** with `PORTAL_BROWSER_TESTS=1 FACEBOOK_BROWSER_CONTEXT_CHALLENGES=1 pnpm exec jest --runInBand platforms/web/facebook/src/__tests__/facebookBrowser.jest-playwright.test.ts`. It preserves zero posts after joining, explicit first delivery and deduplicated retries. Two historical screenshot fixtures rewritten by this harness were restored byte-for-byte.
- Independent standards/correctness and spec review found the missing analytics forwarding and same-tab cancellation, then reported no further actionable source defects after corrections. The separate direct-invitation finding was implemented and re-reviewed.
- Shared TypeScript checking passed. The built artifact audit reports 421 files, 4.48 MB total and 0.58 MB initial resources, with no Jest gaming SDK, native modules or secrets leakage. The focused cancellation run preceded the final direct-invitation metadata change; the broader integrated run covers that final change separately.

All browser verification here uses the actual built web entry with injected SDK fixtures and intercepted service requests. It is not an actual Facebook delivery, recipient acceptance or hosted cancellation reproduction. No real invitation was sent. Firebase/configuration/provider-server paths remain unchanged against the owner-protected baseline `2834dc910a39aa9add734440ddfb8dfd533d30dc`.

## Private test evidence

| Log under `/tmp/` | SHA-256 |
| --- | --- |
| `rq-facebook-social-panel-cancel-red-2026-11-28.log` | `628cacb16d8a6b9ff5d1bd419f762c68148bb36eb33e271f5a6659ac85b38cd4` |
| `rq-facebook-private-admission-red-2026-11-29.log` | `82d3f3b7a3a63592cfac0386a15c0a678954ab8d98ac02f712b8dddeb5a8c0f8` |
| `rq-facebook-social-analytics-red-2026-11-29.log` | `a4c98e443476bf0bf2ff7ccd1c36b1697b354897db29db1d3db492d30c25cca7` |
| `rq-facebook-social-full-browser-2026-11-29.log` | `7b02170cd70d0a2a68b3c050eb9d87a594f9c552b8f6d4c063eb9aa5595fa022` |
| `rq-facebook-social-admission-green-2026-11-29.log` | `7d44cbe59456e8958987421f4252f78c2ee2e09e7dbef9575319b4ab0f735d19` |
| `rq-facebook-web-social-unit-2026-11-29.log` | `57bb883c5def67d183f3a544abbbf98cfde98d9a309d8b33dcd318642b2b66d1` |
| `rq-facebook-web-integration-final-2026-11-29.log` | `232d36542311df74851b0aa0368c0626ee443dfd5cdfd418b08971b287f3947a` |
