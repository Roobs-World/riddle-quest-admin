# NoAdsGames release

This branch owns a dedicated ad-free local Riddle Quest target. It shares the existing classic/daily game, 180 classic riddles in 16 languages, local progression and achievements. Browser-local saves do not provide accounts, cloud saves or multiplayer. Storage must be available. NoAdsGames-specific entry/lifecycle/storage and artifact audits are under `platforms/web/noadsgames`.

## Applicable official API

Checked 30 November 2026: [official publishing contract](https://noadsgames.org/en/publish-game). No runtime SDK is documented; `platformApi.status` is `not-required`. The applicable publishing integration is the implemented multipart POST transport to `https://noadsgames.org/api/publish-game.php`.

Required fields are title, developer_name, email, description, category, monetization, rights_confirmed, rules_confirmed, thumbnail, and either game_package or game_url. Instructions are optional. Category `Puzzle` is an observed option. The ZIP limit is 50 MB, 2,000 entries and 200 MB unpacked; root index.html is required. Covers must show gameplay, be JPG/PNG/WebP and below 3 MB. Advertising is forbidden. Embedded gameplay cannot depend on popups, redirects, forms, downloads, camera, microphone, location or clipboard. The documented result is HTTP 202 with a submission ID, followed by mandatory human review. Publication is separate. No status API is documented. The limit is five successful submissions per IP/hour.

## Prepare and inspect

Use Node 24 and the repository's installed dependencies. Build tooling invokes the installed compiler and Vite directly; it does not install dependencies or modify another worktree. `pnpm release:noadsgames` runs only local preparation. It requires clean `deploy/noadsgames` and runs layout, boundaries, content, locale, type and artifact checks. No tests or browser harness run.

```sh
node platforms/web/noadsgames/scripts/prepare-noadsgames-release.mjs
node platforms/web/noadsgames/scripts/submit-noadsgames.mjs inspect CANDIDATE_SHA256
```

The manifest SHA is the candidate identifier, binding the exact source commit, ZIP bytes, every runtime file, metadata and thumbnail. Immutable copies live in `platforms/web/noadsgames/build/.noadsgames-release-receipts/`. The convenient ZIP is `platforms/web/noadsgames/build/build-noadsgames.zip`. The artifact excludes foreign SDKs, Firebase, telemetry, ads, commerce, network APIs, push, native/server code, source maps and secrets. Packaging rechecks every compressed entry against its audited hash.

`submission.json` identifies RoobsWorld, contact craigbeswetherick@gmail.com and monetization None. The unchanged JPEG cover is from the verified itch.io classic game: source `docs/itch/evidence/hosted-classic-2026-11-30.jpg` on itch-release commit `8d3d3ec49f0c36cd63441cdef67324284a3085da`. Its itch.io header remains visible and is disclosed in the listing; it is not a NoAdsGames-hosted capture. Inspect the image before submitting.

## Explicit submission

Only after reviewing the exact candidate and confirming the distribution rights and ad-free publishing rules:

```sh
node platforms/web/noadsgames/scripts/submit-noadsgames.mjs submit CANDIDATE_SHA256 --confirm-publishing-rights-and-ad-free-rules
```

This command makes one POST. It first fsyncs an exclusive permanent `submission-attempt.json` and never removes it, preventing a retry across candidates after a timeout, crash or ambiguous response. Redirects and automatic retries are disabled. It saves the raw status/body in `submission-outcome.json`; the response schema beyond the documented submission ID is not assumed. If receipt persistence fails, the attempt remains locked. Do not delete the journal to retry: first reconcile with the provider, then record the resolution and prepare an explicitly authorized update.

A clean descendant may add only `docs/noadsgames/` evidence or the documentation index after packaging; source changes require a fresh candidate. No request is made by `inspect`, build or preparation. Do not call a 202 response public deployment: retain the submission ID, provider decision and later exact-hosted-build observation.
