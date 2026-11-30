# Kongregate-only branch and release candidate — 30 November 2026

The owner requested a new Kongregate-only branch and publication when ready. `kongregate-release` was created from `kongregate` at `b5a942a6ac137a087122bb7f7891fe4b3f0cc04a` in its own checkout. The Reddit checkout and existing deployed services were not changed.

The branch now contains only `platforms/web/kongregate`, its shared local gameplay and saves, bundled content, required build tools and unit-test tooling. Other platform projects, backend deployment projects, monitoring tools, unused client source/assets, provider configurations and hosted workflows are removed from this branch. `pnpm build` selects Kongregate. Packaging requires the authorized branch and one clean source commit throughout the operation.

The native SDK integration provides initialization, player display identity, explicit Kongregate login, account-scoped local saves and progress statistics. This change also resubmits validated saved Max statistics after successful restoration, and gives each replacement account session a fresh game instance. The submitted statistics do not grant rewards. Existing content bytes, riddle identifiers and save formats are preserved.

## Exact candidate

- Source: `e6b7aedb2224ac98c0f2b9e186e4fcfd82054d7b`.
- Archive: `platforms/web/kongregate/build/build-kongregate.zip`.
- SHA-256: `26e1bcac7fe0b39956c79358fdac4049cf2dc04d234ce8e7f6b7053d68aeebd7`.
- Size: **1,027,961 bytes**, **23 runtime files**, `index.html` at the ZIP root.
- Manifest: `build-kongregate.zip.manifest.json` beside the archive.
- Immutable copies: `build/.kongregate-release-receipts/artifact-<sha256>.zip` and `.json`.
- Content SHA-256: `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020`, unchanged from the branch base.
- Dependency evidence SHA-256: `4a377153ff5c6d15b47672594558be293dce9cf46783ca8f1d85b2d13bb7e729`.

`pnpm release:kongregate` completed once from this clean source. Its internal production build passed TypeScript, content validation (16 locales, 180 Classic riddles per locale), locale completeness, source boundaries and emitted-artifact verification. The ZIP inventory matches the audited files. Required third-party notices are included. The audit found no foreign gaming SDK, Firebase, analytics, advertising, purchase or push integration, server credentials or unreviewed network endpoint.

The build emitted existing Node/Vite module-format warnings; compilation and packaging succeeded. The owner subsequently authorized Kongregate tests: **12 suites and 110 tests passed**, including the six new session/statistic cases. Local browser checks passed for the recorded gameplay, account, save-recovery and layout cases; see the [full results and limits](browser-checks-2026-11-30.md). No hosted acceptance is claimed from the local SDK fixture. The original archive and all runtime-file hashes remain unchanged.

## Provider state and remaining work

The signed-in account's [developer application page](https://www.kongregate.com/en/developer/apply) was explicitly refreshed and still displayed **Application Submitted**, with review pending. No game archive was uploaded, no upload agreement accepted, and no game review or public publication completed.

After developer approval, follow the [release runbook](kongregate-release.md): review the actual upload agreement, prepare the required media and metadata, upload this exact candidate, configure the four Max statistics, and verify the real private preview. Hosted acceptance includes guest and signed-in play, separate saves and account changes, reload/recovery, actual statistic receipt, Classic/Daily completion, input, responsive layout, lifecycle and privacy. Complete any provider-required payout information, submit for game review and publish only after approval. The owner's launch authorization is recorded; external approvals and hosted verification remain outstanding.

The [listing draft](store-listing.md) reflects this build's actual controls and browser-local saves. There is no Settings screen or sound-control claim. Reduced motion is available through Progress.
