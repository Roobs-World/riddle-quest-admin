# General App Review approved; Instant Games publication blocked

Meta approved general App Review submission **1748953122991561** at **05:03:27 UTC on 29 November 2026**. A read-only connector check at **06:09:33 UTC** returned `ACTIONED`, `is_approved: true` and `is_pending: false`. Privacy policy, business verification and data-handling checks pass. These findings replace the earlier pending status for this submission only.

The separate Instant Games reviews still prevent public release. The authenticated dashboard observed at **06:10:06 UTC** showed:

| Requirement | Observed status |
| --- | --- |
| Business Verification | Verified |
| Approved Partner Program Review | Not Submitted |
| Policy Review | Not Submitted |
| Quality Review | Not Submitted |
| In App Ads Review | Approved |

The partner application's **Submit application** and game review's **Create submission** controls were disabled. The application still inherits a locked Lichfield address and the old portfolio website. Those values conflict with the owner's confirmed **3 Wherry Way, Dobwalls, Liskeard, PL14 4NS** and **roobsworld.com**; they must not be submitted as accurate. The form directs corrections to Business Settings.

At **06:10:16 UTC**, the [Publish page](https://developers.facebook.com/apps/1748953042991569/go_live/?business_id=2198725140593714) still reported that the Instant Games business was not approved, the game was unreviewed and available only to developers/testers, and the game was not live. The public-visibility switch was disabled and the final **Publish** control had `aria-disabled="true"`. General App Review approval therefore does not establish game-review approval or public availability.

Production **29**, bundle **30115973488010814**, remains the existing deployment. Its accepted archive SHA-256 is `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2`. This check did not upload, promote, publish or resubmit a review. The [sanitized evidence](facebook-general-review-approved-2026-11-29.json) distinguishes the connector result, dashboard observations and previously verified deployment.

The Statistics layout fix remains committed on `origin/facebook` at `97ef8f040`. Its interrupted release preflight stopped after the license check; a subsequent process inspection found no running preflight, and the canonical gated-artifact receipt still referred to version 29's archive. No new upload-ready artifact or version 30 is claimed. The preflight was not restarted and Facebook branch changes were not migrated to `main` by this documentation unit.
