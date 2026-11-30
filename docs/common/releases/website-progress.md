# Website progress maintenance

The owner requested on 30 November 2026 that `roobsworld.com` be kept up to date
with project progress. Treat a meaningful implementation milestone, provider
decision, verified deployment, public launch or changed release blocker as a
reason to review and update the website during the same work. This is a standing
maintenance instruction, not an unattended service or a promise of continuous
provider monitoring.

The canonical public release record is
[roobsworld.com/deployment-progress.html](https://roobsworld.com/deployment-progress.html).
It is a dated snapshot of observed evidence. The sibling coordinator checkout
`../riddle-quest-releases`, on branch `release-progress`, owns
`docs/common/releases/deployment-progress.json` and its generated HTML. The
coordinator repository is `Roobs-World/riddle-quest-admin`. Do not create a second
release ledger in this checkout or independently edit the portfolio's public
tracker copies.

## Record progress and publish it

1. Compare the milestone with the coordinator's latest record and evidence.
   Update only changed facts, keep the observation date, link the supporting
   evidence and preserve unrelated contributors' work. Distinguish reported
   facts from independently verified observations. Implementation, candidate
   builds, uploads, review submissions, approval and public availability are
   separate states; a branch or artifact does not prove a live release. Retain
   blockers and unverified acceptance work explicitly.
2. In the coordinator, regenerate the page with
   `node scripts/release/build-deployment-progress.mjs`, then commit and push
   the completed record to its `release-progress` branch under that checkout's
   instructions. Avoid a publication when the public content is unchanged.
3. In `../portfolio`, follow
   [`docs/deployment-progress-publication.md`](../../../../portfolio/docs/deployment-progress-publication.md)
   for the existing scoped publication workflow. Its full local path is
   `/home/craig-beswetherick/Documents/portfolio/docs/deployment-progress-publication.md`.
   Sync from `../riddle-quest-releases`, check the sync, prepare the verified
   production snapshot, stage it, wait for the build to be Ready and promote
   that exact deployment. Use the runbook's source preservation and publication
   journal; reconcile an uncertain outcome before retrying.
4. Confirm the public HTML, sanitized data and metadata match the intended
   coordinator revision. Retain the required readiness checks, public URL,
   observation time, source revision and deployment receipt. Report an update
   as published only after these checks pass. Keep credentials and private
   evidence out of the public files.

The portfolio workflow replaces only the three tracker files on a verified
production source snapshot. Preserve unrelated local changes, website routes
and gateway behavior. Keep public artifacts and private operations records
separate; an admin dashboard refresh does not update the public tracker.

## Reader-facing milestones

Review the public Riddle Quest case study and relevant news when a milestone
changes what visitors can understand or play. Use verified, reader-relevant
facts and accurate platform availability. Prefer updating the existing case
study or a relevant existing post over duplicating the same announcement.
Follow the portfolio's content and publication workflow for those changes;
the tracker-only deployment path does not publish unrelated page edits.

The existing daily blog process remains draft-only. Its policy is documented
in `../portfolio/docs/daily-project-posts.md`; this instruction does not change
its schedule or automatically publish its drafts. Coordinate any manual news
update with existing drafts and published posts to avoid duplicate articles.

Run tests and browser test harnesses only when explicitly requested. Perform
the website build and scoped publication checks required by its runbook. A
website progress update does not authorize another game upload, game
publication, review submission, enabling CI workflows or spending hosted
runner allowance.
