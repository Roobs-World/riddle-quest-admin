# CrazyGames online source and setup artifact

Source: `ff5605b55a3c2421f1df2e3da0a34d4c560d5813`, pushed to
`deploy/crazygames` on 30 November 2026. This implements the owner-requested
online multiplayer and native paid shop in addition to the guest solo SDK.

## Implemented and reviewed

- Native `IN_GAME_AUTH` exchange, renewable App Check, in-memory Firebase identity,
  generation-safe deletion and account retirement.
- Authoritative Classic/Daily and live/recorded races, invitation/resume links,
  actual room reporting, multiplayer history and opt-in presence.
- Native personalized Store catalog, checkout, inventory and consumption, with
  verified Xsolla fulfillment, idempotent grants/refunds and payment recovery.
- Native lifecycle/audio, friends, guest Data saves, result-boundary midgame ads,
  menu banners, optional rewarded hints and server-bounded extra attempts.

Independent static security review found no actionable defects in identity,
multiplayer ownership, commerce or the packaging boundary. Frontend review found
and resolved late completion telemetry, invitation resume and presence lifecycle
races. Persisted opt-out also retries server consent revocation after reload.

## Verification

The exact clean source completed the setup packager's production build, shared
TypeScript, 16-locale audit, bundled content audit, provider source/dependency
boundaries and final artifact hash audit. The backend passed TypeScript emission,
lint, module cycles, directory layout, deployment artifact and capacity checks:
300 modules, 602 upload files, zero reserved warm instances. The monetization
policy audit passed. No tests, gameplay browser harness or live paid purchase ran.

| Artifact fact | Observed value |
| --- | --- |
| Purpose | `portal-setup-only` |
| Files | 395 |
| Runtime bytes | 6,132,680 |
| Archive bytes | 3,708,516 |
| ZIP SHA-256 | `80bb2031d689bde73e8d3f621c71941dc646e6819b7034ec555f14e7002db547` |
| Dependency evidence SHA-256 | `79b7188168c040e48f8f0cf79f9cd6ee78bf5af7d2d17a1ecee7e9e8226aa393` |
| Public configuration fingerprint | `4270b9c6551d7e141e532c3b5b9bbedbc387299536d0d7a9a92052805e5cd66b` |

The retained upload directory is
`platforms/web/crazygames/build/candidates/ff5605b55a3c2421f1df2e3da0a34d4c560d5813/dist`.
The sealed manifest is `build/build-crazygames-portal-setup.zip.manifest.json`
beneath this provider root. The portal requires a folder, not this ZIP.

## Remaining activation boundary

The portal's My Games view was empty and the new-game form required files before
Preview; no numeric game ID or actual hosting origin was yet available. This
setup-only upload obtains those values. It cannot authenticate online players
and must not be submitted as the completed multiplayer release. Normal release
packaging correctly rejects the missing `VITE_CRAZYGAMES_GAME_ID`.

After obtaining the ID/origin, configure and deploy the reviewed backend, commit
the real public game configuration, build a new candidate and observe exact
hosted identity, two-player behavior, account transitions and purchase/refund
fulfillment. Native Store and leaderboards require provider invitation and remain
disabled until configured. Instant multiplayer placement remains unselected:
the current entry opens the race lobby rather than automatically creating a room.
No CrazyGames publication or hosted acceptance is claimed by this receipt.

## Provider setup observation

The sealed folder was uploaded through the portal's documented directory chooser.
The saved draft is
`ca04d0bb-1715-402c-b830-be2222501929`; this submission UUID has **not** been
verified as the authentication token's `gameId` and must not be substituted for it.

The initial preview exposed a disabled Data Module because the progress-save
radio was set to backend-associated accounts. Selecting **Yes, using the Data
Module from the CrazyGames SDK** corrected startup without changing or reuploading
the artifact. That setting is required for both guest saves and signed-in client
recovery/preferences; trusted backend identity and currency remain separate.

The current [setup preview](https://www.crazygames.com/preview/ca04d0bb-1715-402c-b830-be2222501929?gameBuildId=cbe2a801-f3aa-433b-b3be-9aa58aa4db6d&qaTool=true&role=developer)
uses provider build `cbe2a801-f3aa-433b-b3be-9aa58aa4db6d`. The actual observed
iframe origin is `https://riddle-quest-edo.game-files.crazygames.com`.
The guest menu displayed Classic 1/180, the Daily puzzle and progress controls;
the visible SDK log included `loadingStart`, `loadingStop` and 0% completion.
This is limited startup evidence. No puzzle was played, paid order made, two-player
session exercised, QA completion clicked or final review submitted. Authentication
`gameId`, backend deployment and Store activation still require resolution.
