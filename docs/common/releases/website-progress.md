# Website progress maintenance

The owner's standing request of 30 November 2026 is to keep `roobsworld.com`
up to date with reported project progress. Review and update the website during
the same work when an implementation milestone, provider decision, deployment,
public launch or release blocker changes. This is ongoing maintenance during
project work, not an unattended service or continuous provider monitoring.

This coordinator checkout, on `release-progress` in
`Roobs-World/riddle-quest-admin`, owns `deployment-progress.json` and its generated
HTML in this directory. The canonical public record is
[roobsworld.com/deployment-progress.html](https://roobsworld.com/deployment-progress.html).
Do not create another release ledger or independently edit the portfolio's copies.

## Update and publish

1. Update changed facts in the [release record](deployment-progress.json), link
   evidence and retain its observation date. Label owner reports separately from
   independently verified observations. Implementation, builds, uploads,
   submissions, approval and public availability are separate states. Preserve
   blockers, unverified acceptance work and unrelated contributors' changes.
2. Regenerate with `node scripts/release/build-deployment-progress.mjs` and check
   with the same command plus `--check`. Commit and push the completed record to
   `release-progress`. Avoid a publication when public content is unchanged.
3. In `../portfolio`, follow the existing
   [scoped publication runbook](../../../../portfolio/docs/deployment-progress-publication.md).
   Sync from this checkout, check the sync, prepare the verified production
   snapshot, stage it, wait for Ready and promote that exact deployment. Preserve
   its source branch and private publication journal. Reconcile an uncertain
   upload or promotion outcome before retrying.
4. Verify the public HTML, sanitized data and metadata against the intended
   coordinator revision. Retain the public URL, observation time, source revision,
   readiness checks and deployment receipt. Report publication only after these
   checks pass; keep credentials and private evidence out of public files.

The scoped workflow replaces only the three tracker files on a verified
production source snapshot. Preserve unrelated portfolio changes, routes and
gateway behavior. An admin dashboard update does not publish the public tracker.

## Reader-facing milestones

Review the Riddle Quest case study and relevant existing news when a milestone
changes what visitors can understand or play. Use accurate availability and
evidence-backed facts; prefer updating existing content over duplicate posts.
Follow the portfolio's content workflow for those edits: tracker-only publication
does not deploy unrelated pages.

The [daily blog process](../../../../portfolio/docs/daily-project-posts.md) remains
draft-only. Coordinate manual news updates with its drafts and published posts;
this instruction neither changes its schedule nor automatically publishes drafts.

Run tests and browser harnesses only when explicitly requested. Perform the
website build and scoped publication checks required by the runbook. Portfolio
maintenance does not authorize game uploads, game publication, review submissions,
CI changes or hosted runner spending.
