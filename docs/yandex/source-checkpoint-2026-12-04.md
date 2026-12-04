# Yandex source checkpoint — 4 December 2026

The first native source unit is committed and pushed on `deploy/yandex`:
[implementation `cb675e433`](https://github.com/Roobs-World/riddle-quest-admin/commit/cb675e4332e9a9ace93cea80c8e7e91b08918455),
followed by [evidence `7e770135c`](https://github.com/Roobs-World/riddle-quest-admin/commit/7e770135ce5cadea5b2f705ed09573a2dace3b8e).
It provides SDK startup and lifecycle handling, preference/checkpoint storage,
and composition of the shared full-game UI. It has no configured identity
authority or production entry point, so it is not a deployable game.

The native account boundary checks the verified connector's app, player and
Firebase owner. Firebase remains authoritative for progression and economy;
Yandex storage holds preferences and resumable draft cache only. Purchases,
races and account deletion remain unavailable until their server contracts are
implemented. No ads are requested. The full game remains the intended scope.

Target TypeScript, the existing platform-layout audit and independent static
review passed. Both release entry points rejected packaging before a build:
the normal release command reports the outstanding gates, and the direct neutral
packager no longer accepts Yandex. There is no new native artifact, ZIP hash,
backend deployment, upload, moderation request or public release. No game tests,
browser harnesses or CI ran.

The [exact source receipt](https://github.com/Roobs-World/riddle-quest-admin/blob/7e770135ce5cadea5b2f705ed09573a2dace3b8e/docs/yandex/evidence/source-integration-2026-12-04.json)
contains file hashes and command results. The [implementation handoff](https://github.com/Roobs-World/riddle-quest-admin/blob/7e770135ce5cadea5b2f705ed09573a2dace3b8e/docs/yandex/source-integration-2026-12-04.md)
details the remaining identity/App Check exchange, native purchase proof,
provider-scoped multiplayer, deletion, build and hosted-acceptance work.

The latest [Console observation](../common/releases/evidence/release-queue-checkpoint-2026-12-04-late.json)
remains an access gate: a stale authentication redirect loop was followed by a
timeout from the canonical Console at 23:43 UTC. Developer access and the real
app configuration have not been verified. The tracker keeps this account gate,
partial source integration and historical neutral archive separate.
