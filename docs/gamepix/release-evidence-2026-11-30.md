# GamePix release evidence — 2026-11-30

Status: native SDK candidate packaged locally. Hosted acceptance, account/terms completion, dashboard submission, distribution choice and publication are unverified.

- Branch: `deploy/gamepix`.
- Exact packaged source: `1efabc18316a09fc9da9077c82d1ded59924a15e`.
- Archive: `platforms/web/gamepix/build/build-gamepix.zip`.
- Archive SHA-256: `e63a3b9eb47545f2b219e9ca83589a8b5225dd6c3c12b652f70865fa8da3d61b`.
- Archive size: 1,029,656 bytes across 24 files.
- Runtime size: 1,989,529 bytes, including all 16 language packs.
- Content SHA-256: `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020`.
- Dependency evidence SHA-256: `0dfddb5d8198c6d5b56e3d2d5c916841d10a6e8a980a15f7c0b325a45315ad04`.
- Immutable ZIP/JSON receipts: `platforms/web/gamepix/build/.gamepix-release-receipts/artifact-e63a3b9eb47545f2b219e9ca83589a8b5225dd6c3c12b652f70865fa8da3d61b.zip` and `.json`.

Successful verification:

```sh
node platforms/web/gamepix/scripts/build-gamepix.mjs
node scripts/release/run-platform-release.mjs gamepix --dry-run
node scripts/release/run-platform-release.mjs gamepix
git diff --check
```

The build passed platform ownership, provider boundaries, full-content and locale audits, TypeScript compilation, Vite and the exact artifact audit. The release rebuilt from clean source, checked every ZIP entry name and extracted-file SHA-256, then retained immutable receipts before publishing the convenience archive. It did not install dependencies or modify shared modules. No tests, browser harnesses, hosted SDK execution, account actions or uploads were run.

Emitted HTML was inspected: the manual lifecycle configuration precedes the blocking official SDK script, which precedes the game module. The graph includes the native adapter and shared gameplay consumers; foreign SDKs, backend code, independent ads and external analytics remain absent. Native ad results cannot grant rewards. The package retains classic/daily local progression rather than claiming Firebase multiplayer/economy parity.

Build logs are `/tmp/riddle-quest-gamepix-build-20261130.log` and `/tmp/riddle-quest-gamepix-release-20261130.log`. Existing Vite/Node module-format warnings did not prevent compilation or auditing; no package-wide module conversion was made.

See the [SDK contract](sdk-contract.md) for the sampled public SDK URL/hash and the documented replacement of legacy numeric score APIs with modern gameplay signals. GamePix's standalone SDK simulation does not establish live ad serving. The [release guide](README.md) records the provider checks still required. Subsequent documentation-only commits do not alter the source revision bound into this receipt.
