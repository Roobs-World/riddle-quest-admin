# Deployment branches — 30 November 2026

The owner requested a branch for each deployment, relevant platform APIs, an HTML
progress tracker, and releases to all available targets. This replaces the older
main-only development policy for this release programme. New registrations use
the owner's nominated address, `craigbeswetherick@gmail.com`.

`deployment-branches.json` records the branch and initial source for each of the
49 existing web destinations, Android, Poki, Discord Activities and a maintained
standalone web release. These additional opportunities are work to implement;
their presence in this registry does not claim a working adapter or account.

Existing Reddit, Facebook, itch.io and Kongregate release branches retain their
independent histories. Android starts from the newer `android-expo` store-preparation
branch. Other new branches start from the inspected main source. No existing
branch is reset, and no remote branch is force-pushed.

Create missing branches and inspect their state with:

```sh
node scripts/release/prepare-deployment-branches.mjs
node scripts/release/prepare-deployment-branches.mjs --apply
```

The default is read-only. `--apply` only creates absent local references; it does
not switch worktrees, alter existing references, upload games or publish branches.
It records the actual source commit of newly created references in its output.
Branches are pushed separately after their identities and contents are reviewed.

Each platform branch must retain its own runtime boundary, official SDK/API
contract, build checks and release evidence. Where no runtime SDK is required,
record the provider's official evidence and use its supported publishing flow.
An unavailable private SDK or missing application ID stays an explicit blocker.
Never substitute an invented API or a copied neutral ZIP for an integration.

The HTML tracker is maintained on `release-progress`; deployment branches and
their external accounts remain the source of truth. Build success, upload,
review acceptance, public visibility and successful hosted play are distinct
milestones. The itch.io public release is retained; it must not be recreated as a
new project merely to fit this branch layout.
