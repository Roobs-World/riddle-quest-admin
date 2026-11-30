# Central build exports

Existing verified deliverables are collected in this coordinator worktree's ignored `dist/` directory. This does not rebuild, upload or publish a game. Original source builds and immutable provider receipts remain untouched.

```sh
node scripts/release/distribution/export-release-builds.mjs
node scripts/release/distribution/export-release-builds.mjs --check
node scripts/release/tracker/sync-distribution.mjs
node scripts/release/build-deployment-progress.mjs
```

A platform worker can collect a newly packaged target from any working directory:

```sh
node /home/craig-beswetherick/Documents/riddle-quest-releases/scripts/release/distribution/export-release-builds.mjs --target gamesnacks --source /home/craig-beswetherick/Documents/riddle-quest-gamesnacks
```

Then refresh the tracker using the last two commands above, and run the exporter and tracker `--check` commands. Coordinate coordinator-branch edits with its owner.

Each artifact is under `dist/<target>/<sourceCommit>/<artifactHash>/`, containing `runtime/` (or the original provider `package/` layout), `packages/` for existing ZIP/APK/AAB files, and sanitized `export.json` with every copied file's hash. The artifact hash distinguishes different builds of the same source without overwriting either. `dist/<target>/latest.json` points to the preferred available artifact; `dist/index.json` retains all 53 targets and collected revisions. The tracked [inventory](distribution-artifacts.json) has identical bytes. Files remain local; the public tracker does not expose build download links.

Current native manifests are discovered in registered/sibling worktrees. [Supplemental sources](distribution-sources.json) identify legacy provider receipts and audited runtime/binary evidence. An artifact needs an existing Git commit and a matching retained receipt/archive or per-file inventory. Existing neutral ZIPs are labeled historical review artifacts; no neutral build is synthesized. Missing/mismatched/private files are not substituted. The exact active Jest ZIP is missing despite verified public release. Historical Android APK/AAB exports do not establish current bare React Native or Google Play readiness. The separately classified `historical-expo-upload-signed-aab` matches a complete retained receipt recording prior upload signing and bundle validation; that evidence does not establish a fresh signature check, OAuth acceptance or publication.

The exporter locks mutation, loads the latest index after locking, validates archive paths/duplicates/symlinks, excludes private/configuration/dependency paths, checks copied hashes and writes pointers/indexes by atomic rename. It adopts interrupted but complete unindexed exports only after exact source/receipt/file verification. Re-running preserves immutable bytes and timestamps. If a process is killed while holding `dist/.export-lock`, confirm it is no longer running before removing that stale lock; never remove an active worker's lock.

`--check` verifies the exact target set, inventories/hashes, latest pointers and tracked index. It is an artifact audit, not a game test or browser harness. Hosted acceptance/publication statuses remain independent of whether files are present in `dist`.
