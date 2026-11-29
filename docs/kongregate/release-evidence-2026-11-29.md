# Kongregate candidate — 29 November 2026

The SDK-integrated candidate is packaged. It has not been uploaded, submitted for
review or published. The observed Kongregate browser session is signed out;
developer approval and provider-hosted API behavior remain unverified.

## Exact candidate

- Source commit: `825a2099ee74c6cc10cb4dbac8274eb802ebd715` on `main`.
- Archive: `platforms/web/kongregate/build/build-kongregate.zip`.
- SHA-256: `d5dc23753619b265d5d2c3444cb3e909a0001593e8d9bd0a5889765b1b23264c`.
- Archive size: 1,032,853 bytes; 24 runtime files, with `index.html` at the root.
- Manifest: `build-kongregate.zip.manifest.json` beside the archive.
- Immutable archive and manifest: `build/.kongregate-release-receipts/artifact-<sha256>.*`.

`pnpm release:kongregate` completed successfully from the clean source commit.
Its production build passed TypeScript, platform ownership/dependency boundaries,
release content, 16-locale completeness and emitted artifact audits. The archive
inventory matches the audited files. Content includes 180 Classic riddles per
locale. Read-only runtime review found no critical identity, save ownership or
committed-statistics issue. No test suite or browser harness was run.

The artifact includes the official Kongregate SDK loader, identity, explicit
native login, account-scoped browser saves, readiness and committed-win MAX
statistics. Its audit excludes foreign platform SDKs, Firebase, advertising,
commerce, credentials and unreviewed network endpoints. This is source/artifact
evidence, not proof of successful native API calls on Kongregate.

The build emits existing Vite/Node module-format migration warnings; they did
not prevent compilation or artifact verification.

## Remaining provider steps

Sign in to the owner account, establish developer access, review the upload
agreement and submit this exact candidate using the [prepared listing](store-listing.md).
Configure the four statistics and observe the real private preview using the
[release runbook](kongregate-release.md). Record the preview, review and publication
outcomes before describing the game as live.

The existing `assets/images/icon.png` was visually inspected: it is the branded
purple R character, 1254×1254 PNG. No game screenshot was captured or fabricated.
