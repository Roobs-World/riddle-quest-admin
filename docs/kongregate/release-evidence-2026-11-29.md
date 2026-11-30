# Kongregate candidate — 29 November 2026

This is historical evidence. Use the [30 November candidate](release-evidence-2026-11-30.md)
for the owner-requested Kongregate-only branch and current archive.

The SDK-integrated candidate is packaged. The developer application has been
submitted from the owner's signed-in account and awaits Kongregate approval.
The game archive has not been uploaded, submitted for game review or published;
provider-hosted API behavior remains unverified.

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

## Developer application submitted

After the owner completed sign-in, the browser showed Kongregate account
`grindhead`. Its account menu had no Developer Portal; the footer opened the
[Developer Application Form](https://www.kongregate.com/en/developer/apply).

The application was submitted with:

- Game: **Riddle Quest**; developer display name: **Roobs World**.
- Public support email: `grindheadgames@gmail.com`, previously approved by the
  owner and recorded in the Facebook release evidence.
- Browser-playable: **Yes**; Kongregate release monetization: **No monetization**.
- AI use: **Yes**, with details covering assisted code, SDK integration,
  translations and documentation, and no runtime generative-AI service.
- Existing-store and gameplay-video fields left blank. Recorded Facebook/Jest
  links did not establish a public store release and were not presented as one.

The account email and username were already supplied by Kongregate and were not
changed. After clicking **Submit Application**, the page displayed
**Application Submitted** and stated that Kongregate would review and respond.
This confirms developer-application submission only. No upload agreement was
accepted and no game ZIP was transmitted.

The [official registration guide](https://blog.kongregate.com/hc/en-us/articles/44378696907661-REGISTRATION-How-to-complete-the-Developer-Application-Form)
describes this review. Developer access must be approved before upload; see the
[publishing process](https://blog.kongregate.com/hc/en-us/articles/44395849259661-SUBMISSION-How-do-I-submit-a-game-to-Kongregate-It-s-Easy).

## Remaining provider steps

Wait for Kongregate's developer approval, then review the upload agreement and
submit this exact candidate using the [prepared listing](store-listing.md).
Configure the four statistics and observe the real private preview using the
[release runbook](kongregate-release.md). Record the preview, review and publication
outcomes before describing the game as live.

The existing `assets/images/icon.png` was visually inspected: it is the branded
purple R character, 1254×1254 PNG. No game screenshot was captured or fabricated.
