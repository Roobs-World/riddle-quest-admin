# GameMonetize SDK build evidence — 30 November 2026

Status: native SDK source integration and unconfigured candidate built. No
GameMonetize account, Game ID, upload, Verify Game result, activation or public
release is confirmed.

| Item | Evidence |
| --- | --- |
| Deployment branch | `deploy/gamemonetize` |
| Exact clean built source | `d4245717dc19776aec92bc8d4392739d74fc246f` |
| Runtime | 24 files, 1,990,029 bytes |
| HTML SHA-256 | `ba7c82bb8e6bb745209373cf322fb86efddbcc6f4062daa32dfb968fa22a7f1a` |
| Content SHA-256 | `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020` |
| Dependency evidence SHA-256 | `986786a8f7e6b1c0371389eed79d54e6625c0d1be6892dbf43c677759ad9185f` |
| Assigned public game ID | Missing (`null`) |
| Release ZIP | Not created; configuration gate refused packaging |

The [machine-readable receipt](evidence/build-2026-11-30.json) binds the complete
runtime inventory. The worktree was clean at the exact source before building
and remained clean before this evidence was added. These documentation-only
receipts do not change the source revision identified above.

Successful checks: `pnpm build:gamemonetize` ran platform layout, source
boundaries, the release-content audit, all-locale validation, TypeScript,
production Vite compilation and the exact artifact audit. The audit verifies
native SDK/consumer modules, shared lifecycle/save consumers, 16 content packs,
all file hashes, isolated runtime packages and the official SDK URL. Foreign SDKs,
server code/credentials, independent ads/analytics and browser push are forbidden.

`pnpm release:gamemonetize --dry-run` resolves to the dedicated native packager.
An actual preparation invocation failed before building or creating any ZIP with
an explicit assigned-Game-ID requirement. No placeholder was substituted. Once
configured, the packager will require a clean stable source commit and verify
both archive entry names and extracted bytes against the runtime audit; that
configured packaging path has not yet run.

Focused static review covered uncertain ad outcomes, late pause/resume events,
visibility, retired-session transitions, storage-failure propagation and the
absence of rewarded grants. The emitted graph includes the gameplay authority
and boot controller that apply actual pause/input/audio state. Source and graph
checks do not establish provider-hosted behavior. No test suite, browser harness,
SDK execution, live ad request or provider upload ran.

Build log: `/tmp/riddle-quest-gamemonetize-clean-build-20261130.log`.
Missing-ID gate log: `/tmp/riddle-quest-gamemonetize-package-gate-20261130.log`.
Existing Node module-format warnings did not prevent checks. No broad package
module conversion was introduced.

Next: obtain the actual account/game record, commit its public Game ID, package,
upload, complete provider Verify Game and request activation under the reviewed
nonexclusive account agreement. See the [release contract](gamemonetize-release.md).
