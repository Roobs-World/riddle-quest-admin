# Deployment progress tracker

The owner-designated canonical progress page is
[roobsworld.com/deployment-progress.html](https://roobsworld.com/deployment-progress.html).
Publish each accepted status update there and verify the public response against
the generated file. A local or downloaded copy is a dated snapshot. Git retains
the editable source and evidence; the public page is the rollout's point of truth.

Open [deployment-progress.html](deployment-progress.html) directly in a browser.
It is a standalone file with embedded styles and filtering logic. It makes no
network requests until a person opens an evidence, platform or game link. The
whole queue remains readable with JavaScript disabled. Search and status filters
work offline when JavaScript is enabled.

The tracker covers all 49 destinations in
`scripts/release/release-targets.json`, plus Android, Poki, Discord and the new
standalone web opportunity. A destination stays in the tracker when its account,
partner access or current availability is unresolved. It must not be silently
counted as deployed or dropped from scope because it is difficult to release.

## Update a record

Edit [deployment-progress.json](deployment-progress.json), then regenerate:

```sh
node scripts/release/build-deployment-progress.mjs
```

Validate the data and check that the generated HTML matches it:

```sh
node scripts/release/build-deployment-progress.mjs --check
```

This command is a static document check. It does not run game tests, upload,
register accounts, contact providers or modify a release. Commit the JSON and
generated HTML together with any supporting evidence. Do not hand-edit the HTML.
Then sync the generated page into the portfolio's public directory and deploy
the portfolio update through its verified existing Vercel project. Do not report
the canonical page as updated until its public bytes match the generated HTML.

The tracker JSON and rendered HTML omit the registration email. Never put
passwords, API tokens, verification codes, identity documents or signed private
URLs in either file. Reuse existing accounts and projects before registering
duplicates. A new registration preference does not prove that an existing
account's address has changed.

## Record structure

Schema 2 adds `branch.url`, separate `account.dashboard` and `website` observations, `metrics`, and `distribution`. General platform or registration URLs do not prove active accounts. Dashboard status is `unverified`, `activation-required`, or `verified-active`; website status is independently `unverified`, `reported`, or `verified-public`. Verified records require a specific URL, observation date/time, source URL and scope note.

Metrics carry an ID, readable label, numeric value or null, unit, reporting period, source, observation time and limitations. Unavailable is null, never zero. Original provider fields remain in IDs/notes: Jest daily activity series differ, and daily values cannot be summed into unique users. Transaction counts do not establish revenue or currency. Reddit installation observations retain the CLI/dashboard discrepancy. Provider-reported and compressed archive sizes remain separate metrics.

Publication progress is the fraction of verified public destinations only. Other milestones are separate counts. See [central exports](distribution-exports.md) for artifact classifications, missing files and the future export command. After exports, run `node scripts/release/tracker/sync-distribution.mjs` before regenerating HTML.

Each target has an immutable `id`, display `name`, `kind`, `priority`, scope,
official `portalUrl`, a branch record and five separate release-stage records.

| Field | Values | Meaning |
| --- | --- | --- |
| `branch.status` | `planned`, `existing`, `pushed` | Branch intent, observed local branch, or verified remote branch. `commit` identifies the observed revision, not necessarily the deployed source. |
| `api.status` | `integrated`, `needs-integration`, `needs-review`, `not-required-with-source`, `partner-gated` | Source integration is separate from exact-artifact and hosted verification. A no-mandatory-SDK decision needs current official evidence. |
| `account.status` | `unverified`, `available`, `required`, `owner-action`, `pending` | Unknown access, usable account, needed access, a concrete owner step, or a submitted account application awaiting the provider. |
| `build.status` | `unverified`, `not-started`, `candidate`, `verified` | Unknown artifact state, work not begun, a recorded candidate, or a hash-bound verified artifact. Notes state the verification scope. |
| `submission.status` | `unverified`, `not-submitted`, `pending`, `accepted` | The game submission state. Account approval alone does not make a game submission accepted. |
| `live.status` | `unverified`, `not-live`, `reported-live`, `verified-live` | Unknown public state, known incomplete publication, an owner report, or evidence of actual public availability. |

Every stage includes a plain-language `note`. Every row also needs:

- `nextAction`: one concrete action that advances the destination.
- `record.basis`: `repository`, `release-evidence`, `provider-observation` or
  `user-report`, with the date and limits of that observation.
- `evidence`: labelled HTTPS links with `kind` and observation `date`.
- `api.sourceUrl`: the official API or requirements source used for the decision.
- `live.url`: the actual public game URL when available, not a dashboard or upload
  confirmation. A private installation is not a public release.

For Netflix and Yahoo, the official links currently describe the consumer
platform; they do not claim that a self-service publisher portal is available.
Most initial rows are planning records drawn from existing repository metadata,
whose dated research must be refreshed before acting on external requirements.

## Evidence and completion

The initial itch.io record cites its November 30 public-release and exact hosted
file evidence. Reddit cites version 0.0.3's installation proofs while retaining
Private/In Review and the failed startup. Kongregate cites the verified candidate
and pending developer application. Android's newer signed candidate comes from
the Android Expo branch, rather than the older main-branch implementation.

The renderer refuses missing or duplicate destinations, unsupported stage values,
non-HTTPS evidence URLs, public claims without a verified build and release
evidence, and no-SDK decisions without an official source. These checks validate
record consistency; they cannot independently prove that a linked release still
works. Read the provider and artifact evidence before changing the status.

Summary counts are exact row counts, not a completion percentage. Account action
and provider waiting may overlap. A source API declaration, a neutral ZIP or a
created branch never completes publication. A verified public row still records
follow-up work if a required integration or acceptance condition remains open.

The per-deployment branch request explicitly supersedes earlier main-only branch
instructions for this rollout. Branch creation and pushes are tracked separately
from API implementation. The coordinator maintains the rollout's branch map;
this generator never changes Git state. See
[deployment-branches.json](deployment-branches.json) for the source selection and
branch names. The initial tracker records the 53 corresponding `origin` refs
after the successful push. Later branch revisions need a new recorded observation.
