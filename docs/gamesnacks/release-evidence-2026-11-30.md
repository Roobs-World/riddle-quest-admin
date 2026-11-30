# GameSnacks build evidence — 2026-11-30

Status: SDK-integrated engineering candidate, **not submission-ready**. No hosted execution, upload, licensing acceptance or publication was performed in this unit.

- Branch: `deploy/gamesnacks`.
- Exact packaged source commit: `622652a77e35dd96a5acfadf5d2da4546c114155`.
- ZIP: `platforms/web/gamesnacks/build/build-gamesnacks.zip`.
- ZIP SHA-256: `3cc38777d042822964a5fcc67207b23fbd81a8327d4e45929ff04801ede4b457`.
- Archive: 1,803,077 bytes, 28 regular files.
- Runtime: 1,987,580 bytes; total including metadata/marketing: 2,775,109 bytes.
- Content SHA-256: `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020`.
- Dependency inventory SHA-256: `d40bf3c6ad0c5d80923639b4eac336f8becb6d7b66f973ffed504358ab7180e1`.
- Full ZIP and exact JSON receipt retained at `platforms/web/gamesnacks/build/.gamesnacks-release-receipts/artifact-3cc38777d042822964a5fcc67207b23fbd81a8327d4e45929ff04801ede4b457.zip` and `.json`.

Successful commands:

```sh
node platforms/web/gamesnacks/scripts/build-gamesnacks.mjs
node platforms/web/gamesnacks/scripts/audit-gamesnacks-artifact.mjs
node scripts/release/run-platform-release.mjs gamesnacks --dry-run
node scripts/release/run-platform-release.mjs gamesnacks
git diff --check
```

The release command rebuilt from the clean source commit and verified every ZIP entry's contents against its audited hash. Its direct build gate passed platform layout, provider source boundaries, all 16 locale catalogs, 180 riddles per locale, TypeScript, Vite and the GameSnacks artifact inventory. It used the existing installed compiler/Vite directly, without installing or modifying dependencies. No unit tests or browser harnesses were run.

The emitted runtime includes actual consumers for native readiness, lifecycle/audio, host-only storage, cumulative saved wins, successful/failed completion events, and result-to-menu native browse placements. The graph excludes other providers and Firebase/server code. The package uses no browser storage, direct network API, standalone ad tag, external analytics or invented reward grants.

The build's existing Node module-type warning for shared `webTargetDependencies.ts` did not prevent validation; no package-wide module-format change was made.

Outstanding requirements are machine-readable in the manifest (`submissionReady: false`):

- Rendering uses React DOM; GameSnacks requires Canvas or WebGL.
- Developer licensing, provider-hosted SDK validation and publication are not verified.
- A 1920x1080 horizontal banner is required.
- A 1080x1920 vertical banner is required.
- Three different full-resolution 16:9 or 9:16 screenshots are required.
- 512x512 game and developer icons are required, with no transparency or shadows.

See the [release guide](README.md) and [SDK contract](sdk-contract.md) for scope, official sources and the required provider verification. Subsequent documentation-only commits do not change the source revision bound into this receipt.
