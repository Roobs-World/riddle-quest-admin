# Poki SDK candidate

Riddle Quest has a dedicated `deploy/poki` branch and isolated SDK v2 target. It runs the canonical Classic and Daily game, with all 16 locales and 180 Classic riddles per locale. The current artifact is a local review candidate. No Poki account setup, agreement, upload, hosted acceptance, review submission or public listing is claimed.

## Prepare the exact candidate

From the repository root, using the installed locked dependencies:

```sh
node platforms/web/poki/scripts/build-poki.mjs
node platforms/web/poki/scripts/audit-poki-artifact.mjs
```

After committing source on `deploy/poki` and leaving the worktree clean:

```sh
node scripts/release/run-platform-release.mjs poki
```

The release command rebuilds and audits the committed source, checks every ZIP member against the emitted inventory, and writes:

- `platforms/web/poki/build/build-poki.zip`
- `platforms/web/poki/build/build-poki.zip.manifest.json`
- Private immutable copies under `platforms/web/poki/build/.poki-release-receipts/`.

The manifest binds the source commit, archive SHA-256, per-file SHA-256, dependency evidence and content fingerprint. It records `hostedAcceptance: false`. No credential or account-issued game ID is needed to construct this core SDK candidate. The release script makes no provider writes and never installs dependencies. Build checks are static/type/content/artifact checks; they do not establish browser or device acceptance.

## What the candidate includes

See the [native API inventory and ownership boundaries](sdk-contract.md). Players get the shared full game. Native commercial breaks occur only when the player leaves a won result for the next riddle; the full game spends coins on hints, so no rewarded hint is offered. Poki owns ad frequency. SDK failure leaves the local game playable, and unavailable browser storage produces a translated unsaved-progress warning. Login is optional. Login and the daily share link sit in the Poki header outside active gameplay.

The paid shop and authoritative online multiplayer remain unavailable in this candidate. That does not mark the broader multiplayer integration complete. Poki token verification needs an account-manager key and approved backend access; the existing server economy must stay authoritative. Netlib and AUDS are documented separately in the inventory rather than presented as implemented capabilities.

## Provider activation

1. Obtain Poki developer access and review the actual agreement. Only a compatible **non-exclusive** offer fits the owner's multi-platform release. Poki documents a non-exclusive licensing route for games already available elsewhere, but no offer has been received or accepted here. [Partnership models](https://developers.poki.com/guide/revenue-deal-types).
2. Prepare factual team/company/country metadata, a playable build link or video, and three actual gameplay screenshots. The public form requires all three screenshots; generated covers are not substitutes. Use `craigbeswetherick@gmail.com` for authorized registration. [Submission form](https://developers.poki.com/guide/share).
3. Upload the exact manifest-bound artifact through the approved Poki route. Capture the provider's build identifier and artifact hash.
4. Observe loading, native lifecycle sequencing, ads, save restoration, login/opt-out and Daily links in Poki Inspector and hosted review. Record actual platform results; a passing local audit cannot replace them.
5. Complete device and keyboard acceptance, QA and publication review, then retain the public listing URL. Submission, acceptance and publication are distinct states.

## Acceptance still required

The candidate contains responsive layouts, native keyboard controls, a pause dialog with contained/restored focus, touch controls, muted/inert ad interruption and a header reserved for the Poki pill. Inspect desktop, tablet and mobile, including 640×360, 836×470 and 1031×580; validate portrait/landscape, soft keyboard and safe areas. Also verify ad blockers, private browsing, storage denial, loading failure and reconnect behavior. [Poki requirements](https://developers.poki.com/guide/requirements-quality).

The audit rejects other provider SDKs, Firebase, foreign ads, paid commerce, browser push, direct network clients, source maps and untracked runtime scripts. Shared rules and content are bundled locally. No test harness, browser/device verification or external account action was run during this candidate implementation.
