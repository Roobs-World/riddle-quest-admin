# itch.io release operations

## Build and package

Use Node 24.17 or newer and the pinned pnpm version. From a clean `itch-release` commit run `pnpm release:itch`. It builds once, checks types, content, all locales and platform boundaries, audits the emitted dependency graph and writes:

- `platforms/web/itch/build/build-itch.zip`
- `platforms/web/itch/build/build-itch.zip.manifest.json`
- Immutable copies in `platforms/web/itch/build/.itch-release-receipts/`

The manifest binds the source commit, archive hash and every runtime file hash. `index.html` is at the ZIP root, resources use relative paths, and no source maps or credentials ship. The audit enforces at most 1,000 files, paths of at most 240 characters, 500 MB extracted total and 200 MB per file. It also rejects other provider SDKs, direct network APIs, analytics, ads, commerce and push.

The only app-level external link is the privacy page, opened deliberately by the player. The game requires no itch.io SDK, login, API key or backend. All 16 language catalogs and 180 Classic riddles per locale are bundled. Browser-local saves use the stable itch key; old platform saves are not silently migrated.

## Upload and publication

Check the authenticated dashboard for an existing Riddle Quest project before creating another. Select HTML Game, upload the exact ZIP and mark it playable in the browser. Keep the draft private until the hosted game is verified. Use free access; no paid content or donations are required for this release.

Configure a responsive iframe (initial desktop size 1000 by 760), fullscreen support and keyboard/touch instructions. Verify narrow layouts before enabling Mobile Friendly. Check Classic/Daily play, keyboard and touch input, hints, save/reload, language and reduced motion, storage error recovery and page lifecycle. Inspect the uploaded game, not only a local fixture. Record the project URL, observed status, source/hash and hosting checks in release evidence.

The owner explicitly requested deployment and publication. Make the project public once the hosted release is ready, then verify public access independently of the editor. An upload, processed build or preview link alone is not evidence of public publication. Newly presented legal declarations need accurate owner confirmation when required; do not invent rights or factual disclosures.

Official guidance: [HTML5 games](https://itch.io/docs/creators/html5), [Butler](https://itch.io/docs/butler/). Initial project creation may need the dashboard; Butler is optional for subsequent authenticated uploads.

## Validation

The owner authorized focused automated and browser release checks. `pnpm test` runs the retained Jest unit tooling. Build validation runs through the release command. Keep actual test results separate from outstanding hosted checks. Do not enable hosted CI runners.
