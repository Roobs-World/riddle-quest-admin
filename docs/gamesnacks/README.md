# GameSnacks engineering candidate

The `deploy/gamesnacks` branch contains the dedicated provider SDK adapter and an immutable engineering package. It is **not ready for GameSnacks submission or live monetization**: Google requires Canvas or WebGL rendering, while the current game uses React DOM; the inherited marketing images also fail the required dimensions/count. Licensing and exact-artifact hosted validation remain outstanding.

The [2026-11-30 build evidence](release-evidence-2026-11-30.md) records the exact packaged source, ZIP hash and successful checks.

## Included game and APIs

This target uses the canonical local solo game: 180 classic riddles, the daily puzzle, 16 locales, local progression and achievements. It integrates provider-injected GameSnacks readiness, audio, pause/resume, storage, score, successful/failed completion events and native interstitial opportunities. See the [SDK contract](sdk-contract.md) for exact consumers and official references.

Progress is exclusively stored through `GameSnacks.storage`. It is independent of Firebase accounts and other platforms. The package does not expose the hosted multiplayer, global accounts/economy, cross-platform purchases, notifications or social features. No independent Google advertising tag or external game API is added. The provider decides whether an ad is available and appropriate. This implementation has no rewarded-ad offer or ad-based reward grants.

## Build and package

Run from the repository root with the existing locked dependencies installed:

```sh
node platforms/web/gamesnacks/scripts/build-gamesnacks.mjs
node platforms/web/gamesnacks/scripts/audit-gamesnacks-artifact.mjs
```

These commands perform source-boundary checks, content/locale audits, TypeScript compilation, the isolated Vite build, metadata assembly and exact-byte artifact validation. They invoke installed tools directly and do not install dependencies. Unit tests and browser harnesses are not part of this build.

Commit the complete source unit on exactly `deploy/gamesnacks`, then run:

```sh
node scripts/release/run-platform-release.mjs gamesnacks
```

The public `pnpm release:gamesnacks` alias resolves to the same command. Packaging refuses any dirty or changed source commit, uses an exclusive release lock, rebuilds the target, compares every archived byte with the audited file hashes, and retains content-addressed ZIPs and JSON receipts in `platforms/web/gamesnacks/build/.gamesnacks-release-receipts/`. New builds do not erase those receipts. The convenience outputs are `platforms/web/gamesnacks/build/build-gamesnacks.zip` and its `.manifest.json`. Both manifest and audit explicitly report `submissionReady: false` and outstanding requirements.

## Remaining provider requirements

1. Implement the actual game presentation with Canvas or WebGL, or obtain a written GameSnacks exception. Adding a hidden canvas to the DOM game does not meet the requirement.
2. Replace provisional images with a 1920×1080 horizontal banner, a 1080×1920 vertical banner, at least three different full-resolution 16:9/9:16 game screenshots, and compliant 512×512 game/developer icons. The package checks that declared dimensions match existing files; it does not pretend these provisional images meet publication requirements.
3. Complete developer onboarding and licensing using the user-authorized account `craigbeswetherick@gmail.com`. No publisher ID, ad account or private integration contract is invented.
4. Validate the exact finished artifact inside the provider environment: native score/completion events, real pause/resume and ad callbacks including no-fill, storage failure/recovery, audio controls, mobile input, supported aspect ratios and minimum-device performance. Hosted acceptance and publication must be observed before claiming release.

Current requirements: [technical and monetization rules](https://developers.google.com/gamesnacks/developer/requirements), [metadata](https://developers.google.com/gamesnacks/developer/config), [marketing assets](https://developers.google.com/gamesnacks/developer/config/marketing), [developer logo](https://developers.google.com/gamesnacks/developer/config/developer). Checked 2026-11-30.
