# Owner-submitted Meta App Review — 29 November 2026

**Later status:** the [publication follow-up](facebook-publication-status-2026-11-29.md) confirms the general App Review is approved and the data-use checkup complete. Separate Partner, Policy and Quality reviews still block public publication. The observations below retain their original historical scope.

The owner's reported App Review submission is now confirmed **Pending**. This replaces the earlier general-review `UNSUBMITTED` / `is_pending: false` observation as the current status. It does not establish public approval or submission of the separate Instant Games product reviews.

At **03:16:26 UTC**, the Meta review-status connector returned submission **`1748953122991561`**, `PENDING`, `is_pending: true`, `submitted_time: 1795922121` (**03:15:21 UTC**) and no review-completion timestamp. A generic `is_approved` field must not be interpreted as approval of this pending submission, Instant Games product review, or public release.

The authenticated Instant Games product-review page at **03:16:26.333 UTC** separately showed:

| Review | Observed status |
| --- | --- |
| Business Verification | Verified |
| In App Ads | Approved |
| Approved Partner Program | Not Submitted |
| Policy | Not Submitted |
| Quality | Not Submitted |

**Create submission** and **Submit Review** both remained `aria-disabled="true"`. The same follow-up's Publish observation still showed **Unpublished**, with **Complete App Review**, data-handling questions and Instant Games business approval outstanding. The pending general submission does not clear those independent gates.

The product-review private UI receipt has SHA-256 `4e36bab6d58d6ac448cd44c1e856bd4911bb88a0e11bae8925199e0c2aecdac8`. Its raw dashboard text remains private. The [sanitized observation](facebook-owner-app-review-pending-2026-11-29.json) records the bounded fields without account data.

**Production remains version 29**, bundle `30115973488010814`, archive SHA-256 `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2`. This documentation update performs no build, upload, duplicate review submission, publication or backend change. Earlier [Production acceptance](facebook-production-version-29-2026-11-29.md) and gameplay evidence retain their original scope. Public access was not tested in this follow-up.

During the later connected-device checks on 29 November, fresh Meta connector reads still returned `PENDING`, `is_pending: true`, no review-completion timestamp, `app_status: dev_mode`, and `is_live: false`. The requirements read explicitly refused another submission because the previous submission is in review. It reported privacy policy and business verification satisfied, and the requested **Instant Games Zero Permission Access** item's `data_use_checkup` step complete. This newer permission-specific result supersedes any inference that the general App Review data-use step remains unfinished; it does not establish completion of the separate Instant Games product review or the earlier Publish page's other gates. The product-review and Publish UI observations above retain their original timestamps and were not refreshed in this connector-only follow-up.

At **04:39:49.735 UTC**, a subsequent normal reload of the Instant Games product-review page again showed Business Verification **Verified**, In App Ads **Approved**, and Partner, Policy and Quality **Not Submitted**. Expanding the partner application showed its business address and website still inherited the old details in disabled fields. The correct owner-confirmed address is **3 Wherry Way, Dobwalls, Liskeard, PL14 4NS** and website **roobsworld.com**; this follow-up did not alter either saved business field. The form also required its email and business description, and Submit application remained disabled. No security flow, duplicate review submission or publication was attempted. The product-review tab was retained for the owner; Publish was not refreshed in this follow-up.
