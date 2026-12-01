# Configured Playgama package — 30 November 2026

The authenticated MCP connection created the **Riddle Quest** draft application
`cmx2tw0o14lwxn50hu3s20hif` (engine `js`, state `DRAFT`). The coordinating agent
supplied that verified identifier for local configuration. Commit
`595ae6f21cae7c0112a25eb6a9f554eb502f372b` binds the package receipt to this
application and retains the native `playgama` channel. No sandbox publication
was performed or inferred.

`pnpm check:playgama-config` passed. `pnpm release:playgama` then rebuilt and
packaged the target from that clean source revision. The command has a local
handoff boundary and does not upload or publish the game.

## Exact artifact

| Field | Value |
| --- | --- |
| ZIP | `platforms/web/playgama/build/build-playgama.zip` |
| ZIP bytes | 1,037,142 |
| ZIP SHA-256 | `9f25d3596c2ea9e58ef47b6b798e6987abdabccb6f21fa9b89948a641b0f9df5` |
| Runtime files | 29 |
| Unpacked runtime bytes | 2,004,305 |
| Entrypoint | `index.html` |
| Manifest SHA-256 | `87c020266d0b7129ad43c78490fd6dd162fdf87b21aacacbbd51a12df905ca44` |
| Dependency evidence SHA-256 | `308c1185490f6683f4bf2a2a4df85162022b96fc990209c0a03b31e445a76536` |
| Release content SHA-256 | `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020` |

The [sanitized JSON receipt](evidence/configured-package-2026-11-30.json)
contains every runtime file's size and hash. Immutable archive and manifest
copies remain in `platforms/web/playgama/build/.playgama-release-receipts/`,
named `artifact-<ZIP SHA-256>.zip` and `.json`. The generated adjacent
`build-playgama.zip.manifest.json` identifies the exact package source above;
later documentation commits do not change that source identity.

## Completed local checks

The package command passed platform layout and source boundaries, release
content validation (180 riddles in each of 16 locales), locale keys and
placeholders, production TypeScript, the Vite build, artifact ownership and
dependency checks, startup ordering, foreign-SDK exclusion and ZIP member-byte
comparison. The native SDK remains an external mutable CDN dependency, so its
future bytes are not certified by this local archive audit.

The build log is retained locally at
`/tmp/riddle-quest-playgama-draft-package-2026-11-30.log`, SHA-256
`7b77d6ceaa60deb230761d7fafcf509d001fc50ba4d0ca5a88804b50ccc7664d`.
No tests or browser harnesses ran. No Firebase backend/configuration changes,
provider upload, moderation submission or publication occurred in this task.

## Remaining acceptance

This is a configured local handoff, not a completed compliance or hosted
acceptance claim. Provider unpacking and Bridge analysis, exact hosted runtime
identity, native lifecycle and guest/signed-in save behavior, external account
changes, result-boundary ads/no-fill, device and locale checks, the current
provider checklist, distribution choices, moderation and public availability
remain separate work. The manifest explicitly records `hostedPreview: false`.

Use this exact immutable ZIP for any separately authorized upload. Retain the
provider's processing/archive receipt and its actual QA link rather than
constructing a preview URL or treating a draft application as a release.
