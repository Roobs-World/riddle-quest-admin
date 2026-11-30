# Game ID validation correction — 30 November 2026

The shared opaque-string policy replaces inconsistent numeric-only guards in
frontend configuration, backend authentication/identity/commerce and release
preparation. Leaderboard activation evidence uses the same policy. The backend
archive staging list now includes the shared TypeScript helper and JSON policy.
See the [contract and security rationale](game-id-contract.md).

Validation completed for this source unit:

- Production CrazyGames build passed type checking, target boundaries, content,
  locale, dependency and emitted-artifact checks: 395 runtime files, about 5.85 MiB.
  Its output went to `/tmp/riddle-quest-crazygames-game-id-20261130/dist`, separate
  from every retained upload candidate.
- Backend build passed under the pinned Node 22.23.1 runtime, including TypeScript,
  staging, module-cycle, emitted dependency and capacity checks: 301 modules,
  605 upload files and zero reserved warm instances. The first compile also
  passed under the shell's Node 24; the pinned-runtime build is the relevant one.
- Backend lint and source diff checks passed. Independent static security review
  found no actionable issue; signed game-ID equality and token verification
  requirements are unchanged.
- The normal online release guard still rejects the absent actual
  `VITE_CRAZYGAMES_GAME_ID`. No placeholder, draft UUID, sample ID, secret or
  provider activation setting was introduced.

No tests or browser harnesses ran. Static/build results do not establish hosted
identity acceptance or a publishable online release.

## Existing uploaded artifact is unchanged

Before and after the checks, SHA-256 comparisons confirmed the retained setup
ZIP, manifest and candidate seal were unchanged. The setup ZIP remains
`80bb2031d689bde73e8d3f621c71941dc646e6819b7034ec555f14e7002db547`,
from source `ff5605b55a3c2421f1df2e3da0a34d4c560d5813`. This correction is not in
that uploaded artifact. No release packaging, upload or deployment was performed;
a future fully configured release must create its own source-bound receipt.
