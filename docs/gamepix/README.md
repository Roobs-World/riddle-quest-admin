# GamePix SDK release

`deploy/gamepix` owns a real GamePix JavaScript SDK v3 target. It replaces the neutral review archive with the dedicated `build-gamepix.zip`. Source integration and local packaging are complete; account setup, dashboard configuration, terms, distribution choice, hosted verification and publication remain separate.

The [2026-11-30 release evidence](release-evidence-2026-11-30.md) records the packaged source and archive hash.

## Game scope

The package retains the canonical classic and daily game: 180 classic riddles per language, all 16 locale packs, saved progression, local coins/XP, hints, daily streaks and achievements. Its compact save stays below the shared 60 KiB serialization budget. It has no paid goods, cross-platform account/economy, multiplayer, referral system or notifications. These are explicit scope differences from the Firebase-backed game.

The [SDK contract](sdk-contract.md) identifies actual consumers and intentional exclusions. Provider-managed interstitials occur only when the player continues from a saved result to the menu. No timer triggers ads, no rewarded-ad UI is shown, and no callback grants coins or other rewards. The GamePix Player determines ad availability and distribution behavior.

## Build and immutable package

From the repository root with the existing locked dependencies available:

```sh
node platforms/web/gamepix/scripts/build-gamepix.mjs
node platforms/web/gamepix/scripts/audit-gamepix-artifact.mjs
```

The build checks platform boundaries, full content, locale consistency, TypeScript and the emitted Vite artifact. The audit proves SDK ordering, real consumers, module ownership, file hashes and the absence of foreign providers, external analytics, direct network APIs and unsupported legacy GamePix calls. Installed tools run directly; no dependency installation is performed.

Commit the complete unit on exactly `deploy/gamepix`, then package:

```sh
node scripts/release/run-platform-release.mjs gamepix
```

The `pnpm release:gamepix` alias resolves to that command. It refuses dirty/changing source and concurrent packaging, rebuilds the target, validates every ZIP entry's bytes, and retains immutable content-addressed receipts under `platforms/web/gamepix/build/.gamepix-release-receipts/`. Convenience outputs are `platforms/web/gamepix/build/build-gamepix.zip` and its `.manifest.json`. Rebuilding does not erase receipts. Neither command uploads or publishes anything.

## Provider handoff

Use the authorized registration email `craigbeswetherick@gmail.com`. Complete dashboard metadata and terms, declare the SDK integration and the actual single-player scope, and explicitly resolve the Allow Distribution setting. Do not declare multiplayer integration for this build.

Before submission, observe the exact ZIP in the GamePix validation toolkit/player: startup/first gameplay, 640×480 and mobile layouts, save restoration/failure, account switching, hidden-page and native pause/resume, real ad/no-fill behavior, and input after returning from ads. Supply representative icon/cover assets and confirm the provider's content requirements. No browser/device harness or hosted validation was run as part of this source unit.

Local SDK ad simulation is not evidence of real ad serving, revenue, account authentication or hosted acceptance. No GamePix game ID, token, private key or backend credential is invented or embedded.

Official sources checked 2026-11-30: [GamePix developer programme](https://partners.gamepix.com/developers), [SDK v3 guide](https://partners.gamepix.com/sdk/doc/javascript), [submission requirements](https://partners.gamepix.com/guidelines/submission).
