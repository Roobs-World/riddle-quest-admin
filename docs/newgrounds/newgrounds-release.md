# Newgrounds API release

This branch replaces the provider-neutral Newgrounds handoff with a dedicated HTML5 entry and typed adapter for the official Newgrounds.io v3 gateway. Source integration and local artifact checks are complete; no Newgrounds account, project, real API IDs, hosted acceptance or public release is recorded here. The committed configuration deliberately contains null IDs. `release:newgrounds` fails before creating an upload-ready ZIP until the configuration gate passes.

## Game scope and limits

This target retains the previous local build's classic and daily game, 180 riddles in each of 16 languages, progression, hints, local achievements and game settings. It adds Newgrounds account features without changing the shared backend. It does not include the hosted game's online races, multiplayer, Firebase cross-platform identity/economy, payments or notification manager registration. These are material differences from the full hosted game, not equivalent APIs supplied by Newgrounds.

The six initially mapped medals are `first_win`, `classic_5`, `daily_completed`, `perfect_guess`, `lesson_learned` and `streak_3`. Other local achievements remain in the game without a Newgrounds medal unless an additional real mapping is configured. Medal IDs never stand in for local achievements or grant additional coins.

The direct gateway path is expressly supported by the [official getting-started guide](https://www.newgrounds.io/get-started/) and [request/response protocol](https://www.newgrounds.io/help/communicating-with-the-server/). No external JavaScript SDK is downloaded. The maintained [official JavaScript SDK](https://github.com/PsychoGoldfishNG/NewgroundsIO-JS) and its pinned source at commit `8c72515` were inspected for the session and save-slot behavior; no SDK source or third-party dependency was copied into this build.

## Actual consumers

| Provider API | Game consumer and boundary |
| --- | --- |
| `App.checkSession`, `App.startSession` | Verify the host's `ngio_session_id` or create a Passport session. An ID alone never establishes a signed-in account. Focus and periodic login polling revalidate the session. |
| Passport URL from the verified session | A player-clicked login button opens the returned HTTPS Newgrounds URL. The game does not receive passwords or ask for credentials. Login can be cancelled and expires locally after five minutes. |
| `App.endSession` | Explicit logout/cancel retires the old account immediately. A failed remote logout never silently restores it. |
| `Gateway.ping` | Keeps a visible signed-in session alive every five minutes. Expired-session errors retire that session. |
| `CloudSave.loadSlot` | Loads the current signed-in user's configured slot, then downloads only the returned URL from an explicitly configured Newgrounds origin. No cross-app slot is read. |
| `CloudSave.setData` | Saves only after successful load, through the shared save gate. Provider errors block the pending save with the existing retry/recovery UI. A cloud failure never becomes a fresh save or falls back to someone else's local progress. |
| `Medal.getList`, `ScoreBoard.getBoards` | Verify configured IDs belong to the real project before posting awards. Returned metadata is not executed or used as arbitrary links. |
| `Medal.unlock` | Maps earned achievements from a newly committed round. Later committed rounds retry unconfirmed medals using the same account's saved achievement IDs. A medal response never grants local rewards. |
| `ScoreBoard.postScore` | Posts committed total wins, highest classic level and best daily streak to three non-incremental boards; failures do not undo the completed local save. |

Guest progress remains in its own Newgrounds browser-storage key. Signed-in progress uses the account's provider cloud slot. Login/logout remounts the game with a new immutable account scope; there is no guest merge or cross-account migration. Queued awards retain the original verified session and stop after retirement. Credentials are kept in memory; the host query credential is removed from browser history where permitted, and requests use no-referrer. Session IDs are never saved in game data or logged.

Page visibility, login/session validation and pagehide pause the local game and its audio. Newgrounds does not expose the readiness/gameplay callbacks of some other portals, so the local contract's readiness methods are no-ops rather than fabricated API calls. There is no ad SDK, direct Google ad code, rewarded-ad flow or fabricated ad reward. Unused analytics/referral components are not called without a real feature consumer.

## Project configuration gate

Create the real game project through [Newgrounds Projects](https://www.newgrounds.com/projects/games/new), then use its API Tools. The account owner is `craigbeswetherick@gmail.com`. Fill `platforms/web/newgrounds/newgrounds.config.json` using that project's actual settings:

1. `appId`: the project's public API identifier; never an account password, private key or example ID.
2. `apiEncryption`: this adapter supports the documented unencrypted execute format. The portal's optional API encryption is enabled by default and **must be reviewed deliberately**. Set `disabled-in-project` only after that exact portal setting is confirmed. The code does not alter it. If encryption is to remain enabled, implement the official encrypted-execute contract before release; leaving this field `unconfigured` blocks packaging. HTTPS and signed user sessions remain required either way.
3. `cloudSave.slotId`: an actual slot allocated for this game. `origins`: exact HTTPS origin(s) observed in its authenticated slot download responses, restricted to Newgrounds-owned domains. No speculative download origin is provided. The adapter imposes a conservative 1,000,000-byte application save limit; the current game's compact save is well below it.
4. `scoreboards`: real IDs for the three named local counters. Configure all three to retain the highest value, descending, **not incremental**, then set `mode` to `high-score-descending`. The public board-list response contains IDs/names but does not attest sorting or aggregation settings, so those settings require portal verification.
5. `medals`: real Newgrounds medal IDs keyed by the six local achievement IDs above. Additional entries must map to achievements actually supported by `src/progression/achievements/localAchievements.ts`. All configured IDs must be populated and distinct within medals/boards.

Client-side achievements and scores are not tamper-proof competitive or monetary authority. Optional API encryption obfuscates requests; it does not turn a browser client into trusted server authority. This local target intentionally does not exchange these results for the backend's paid or global economy. See the [official encryption explanation](https://www.newgrounds.io/help/encryption/).

## Build and package

Work on the user-authorized `deploy/newgrounds` branch. The source, HTML, adapter, styles, config and release scripts are owned by `platforms/web/newgrounds`; all game content is bundled. Root commands:

```sh
pnpm build:newgrounds
pnpm audit:newgrounds-artifact
pnpm check:newgrounds-config
pnpm release:newgrounds
```

The first two commands may validate an unconfigured **integration candidate**. They do not assert API credentials, hosted behavior or publication. The last two fail while real project configuration is missing. Packaging additionally requires the same clean `deploy/newgrounds` source commit throughout the build, takes an exclusive package lock, audits the emitted dependency graph and bytes, verifies every ZIP member hash, and records an immutable source/artifact receipt. It does not upload, publish or modify portal settings.

Output: `platforms/web/newgrounds/build/dist/`; after successful configuration and packaging, `build/build-newgrounds.zip` and its manifest. The 20 MB artifact budget is an internal guard, not a claimed current provider upload limit. The artifact audit checks source-bound configuration, API consumers in emitted chunks, the 16-locale content manifest, exact file/hash inventory, absence of another platform's SDK, backend credentials, ads, analytics, server/native code and source maps. Its network boundary permits the fixed Newgrounds gateway, Newgrounds Passport and the real save download origins supplied in configuration.

## Validation recorded 2026-11-30

Root TypeScript build, source ownership audit, platform layout audit, 16-locale key audit, release content audit, production Newgrounds Vite build and emitted artifact audit passed. The unconfigured artifact contains 24 files, 2,004,735 bytes (approximately 1.91 MiB). Both the configuration command and release preparation reject the missing real IDs/settings. No tests or browser harness were run, as instructed. No authenticated API call, portal upload or hosted acceptance is claimed.

Before publication, inspect the exact configured archive in the project's private preview: guest-to-login separation, logout and expired sessions, two different accounts, reload/cloud continuity, a failed cloud write and retry, a real committed medal, accepted non-incremental scores, mobile layout/audio and privacy links. Confirm the IDs/catalog and cloud download origin against the actual project; never substitute a debug response for a live award/save receipt. Cloud-save overwrites do not offer compare-and-swap in the public API: simultaneous play on multiple devices follows provider last-write semantics and is not a conflict-free multiplayer save system.

Official contract references reviewed on 2026-11-30: [components](https://www.newgrounds.io/help/components/), [session/object models](https://www.newgrounds.io/help/objects/), [Passport lifecycle](https://www.newgrounds.io/help/passport/), [HTTP protocol](https://www.newgrounds.io/help/communicating-with-the-server/), [encryption](https://www.newgrounds.io/help/encryption/) and [official JS SDK repository](https://github.com/PsychoGoldfishNG/NewgroundsIO-JS).
