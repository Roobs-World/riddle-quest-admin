# GamePix SDK release

`deploy/gamepix` owns the native GamePix v3 entry and its isolated HTTPS gateway to the canonical game authority. The verified dashboard game is [Riddle Quest — 1DE8SQ](https://my.gamepix.com/games/riddle-quest). Its [public GamePix listing](https://www.gamepix.com/play/riddle-quest) is available and shows a 2 December 2026 release date.

The [4 December public artifact evidence](evidence/public-artifact-2026-12-04.json) binds the public Play now iframe to version `3MuaxeKypBmFiFdZf87sEAY2LqX` and source `f1f5355c9c1a0b9a255a5c45cac3f7780654dd18`. All 417 runtime files returned anonymous HTTP 200 and matched the immutable package hashes: 5,708,166 unpacked bytes from ZIP `1a63106854275a450ff2f075bb9f35a2229b8d3f2cce21cf7089487e7cc8060e` (3,592,197 bytes). These are public artifact observations, not a new gameplay or device acceptance run.

The published package has its hosted gateway configured. Paid shop activation remains disabled pending approved native/Xsolla billing. The [30 November package evidence](native-hosted-evidence-2026-11-30.json) records the earlier guest preview with a null gateway; it is historical and does not describe the public version. The coordinator's [release record](https://github.com/Roobs-World/riddle-quest-admin/blob/release-progress/docs/common/releases/deployment-progress.json) retains the separate provider review and hosted-preview observations.

## Game and native API scope

Guest play retains all 180 Classic riddles in each of 16 languages, Daily play, save/recovery, local progression, coins/XP, hints, streaks and achievements. Native synchronized storage uses one known key. Guest balances are never imported into the hosted account.

The hosted composition uses the canonical Classic/Daily authority, server-owned economy, profile, leaderboard, achievements, saved recovery projection, recorded races, live races, rematches, history, username invitations and rival safety controls. GamePix native identity, token renewal, friends, backpack, room presence, join listener, invite panel/link and instant multiplayer have real consumers. See the [SDK contract](sdk-contract.md) and [backend activation contract](hosted-contract.md).

Native interstitials are requested only at result boundaries. Provider pause/resume and page visibility stop interaction/audio; ad success never grants rewards. No rewarded-ad UI, foreign ads, Firebase browser SDK, external analytics, external checkout or notification SDK ships.

## Build and immutable package

Use installed dependencies from the repository root:

```sh
node platforms/web/gamepix/scripts/build-gamepix.mjs
node platforms/web/gamepix/scripts/audit-gamepix-artifact.mjs
```

The target command checks source boundaries, full content, locale consistency, TypeScript and the emitted dependency/file inventory. The audit verifies native and hosted consumers, independent audio/input pause, fixed native-proof HTTP paths, allowed runtime packages and absence of foreign SDK/server credentials. It builds no Jest artifact and runs no tests or browser harness.

Commit the complete source on `deploy/gamepix`, then:

```sh
node scripts/release/run-platform-release.mjs gamepix
```

The `pnpm release:gamepix` alias resolves to this command. Packaging refuses dirty/changing source, rebuilds, verifies every ZIP entry against the audited bytes and preserves immutable archives/receipts in `platforms/web/gamepix/build/.gamepix-release-receipts/`. Convenience files are `build/build-gamepix.zip` and its `.manifest.json`. The receipt labels whether a gateway is configured; configuration is not hosted acceptance. These commands do not upload, deploy or publish.

After packaging, the coordinator can collect exact bytes under central `dist/gamepix/<sourceCommit>/`:

```sh
node /home/craig-beswetherick/Documents/riddle-quest-releases/scripts/release/distribution/export-release-builds.mjs --target gamepix --source /home/craig-beswetherick/Documents/riddle-quest-gamepix
```

## Remaining follow-up

1. Keep public artifact identity, provider approval and observed gameplay separate. The 4 December HTTP comparison proves the exact bytes are publicly served; it does not recheck current backend correctness, login, cloud saves, multiplayer, native ads or physical devices. Preserve the coordinator's dated hosted-preview acceptance scope.
2. Resolve native/Xsolla commerce permission, actual catalogue and server-verified idempotent fulfillment before enabling purchases. No GamePix v3 payment API was documented, and permission for external Stripe checkout has not been established.
3. Keep dashboard descriptions aligned with enabled gameplay and record provider distribution changes as they occur. A public listing does not establish distribution across every GamePix partner channel.
4. When further runtime acceptance is explicitly requested, record actual public Player login/cancellation/renewal/logout/switch, interrupted deletion/recreation, saves and failures, both multiplayer modes, invites, room leave, pause/background, ads/no-fill, and mobile/640×480 observations against the exact served version.

[Historical solo package evidence](release-evidence-2026-11-30.md) remains historical. The current package receipt is the source of exact bytes. Official sources checked 2026-11-30: [SDK guide](https://partners.gamepix.com/sdk/doc/javascript), [submission rules](https://partners.gamepix.com/guidelines/submission), and owner portal `https://my.gamepix.com/sdk/doc` observed by the coordinator at 04:11 UTC.
