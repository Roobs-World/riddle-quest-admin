# GamePix SDK release

`deploy/gamepix` owns the native GamePix v3 entry and its isolated HTTPS gateway to the canonical game authority. The verified dashboard game is [Riddle Quest — 1DE8SQ](https://my.gamepix.com/games/riddle-quest). Account, Info, Editorial, icon and cover are saved. No game ZIP has been uploaded or submitted.

The [native and hosted package evidence](native-hosted-evidence-2026-11-30.json) records the exact source and archive.

The current public configuration has `gatewayUrl: null`. Its package runs guest Classic/Daily and contains the complete hosted game behind a visible activation gate. This is a **native guest preview with gated hosted code**, not an accepted online release. Paid shop activation also remains gated; the interface says it is unavailable.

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

## Remaining release gates

1. Deploy and verify the GamePix gateway with its UID secret, exact observed Player origins, TTL cleanup, canonical content/race rollout and verified native JWT acceptance. Set the real deployed URL in public configuration and rebuild; never insert a placeholder endpoint.
2. Resolve native/Xsolla commerce permission, actual catalogue and server-verified idempotent fulfillment before enabling purchases. No GamePix v3 payment API was documented, and permission for external Stripe checkout has not been established.
3. Update dashboard text from the previous solo scope once the hosted candidate is activated. Upload the exact rebuilt archive, resolve the explicit distribution setting and any required terms.
4. Observe actual Player startup, login/cancellation/renewal/logout/switch, interrupted deletion/recreation, server saves and failures, both multiplayer modes, instant/incoming/friend invites, native room leave, pause/background and ad/no-fill behavior. Check mobile and 640×480 layouts. Static checks do not establish any of these hosted outcomes.
5. Submit for provider review and independently verify public availability.

[Historical solo package evidence](release-evidence-2026-11-30.md) remains historical. The current package receipt is the source of exact bytes. Official sources checked 2026-11-30: [SDK guide](https://partners.gamepix.com/sdk/doc/javascript), [submission rules](https://partners.gamepix.com/guidelines/submission), and owner portal `https://my.gamepix.com/sdk/doc` observed by the coordinator at 04:11 UTC.
