# Discord payment queue health — 6 December 2026

The existing two-job payment worker now reports aggregate queue depth, original pending age and completed/retired/deferred outcomes. This addresses the source instrumentation prerequisite recorded in the native candidate; it does not establish observed live metrics or paid readiness.

The [machine-readable receipt](2026-12-06-commerce-queue-health.json) seals the checked source, focused tests, index declaration and emitted helper by SHA-256 against base `35cbbff07515d56de9703e2f75628f4813da6cf9` on `deploy/discord`. The existing frontend candidate is unchanged.

Verification passed:

- Two focused hermetic Jest suites, 15 tests: lower-bound/cap semantics, future-retry age beyond the sample, invalid clocks, privacy, unchanged payment outcomes/backoff, and original worker errors preserved through health read failures, logger failures and timeouts.
- Target test-source type checking and the production backend type/module-cycle checks.
- Platform and Functions directory-layout checks.
- Backend build, deployment-artifact and capacity audits: 299 compiled modules, 600 upload files; zero warm instances and no maximum-instance resets.
- Whitespace diff check.

The new health reads return at most 43 document snapshots and wait at most three seconds. The [runbook](../release.md#payment-queue-health) documents non-atomic observations, lower-bound counts, invalid/missing-clock limitations, diagnostic warning codes and the required `state ASC, createdAt ASC` index.

No deployment, index creation in Firestore, provider mutation, purchase, paid activation or hosted acceptance was performed. The tests use mocks and do not demonstrate that the production index is ready. Actual deployed health observations remain a separate pre-activation requirement. Grant authority, retries, the two-job processing limit and five-minute schedule are unchanged.
