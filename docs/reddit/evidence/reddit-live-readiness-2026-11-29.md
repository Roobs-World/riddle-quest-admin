# Reddit live-release readiness — 29 November 2026

Later that day, stable **0.0.2** was submitted for Public review and installed in
the private development community. The owner dashboard confirms **In Review**;
actual visibility remains **Private**. See the
[new submission and exact-runtime evidence](reddit-public-review-0.0.2-2026-11-29.md).
The observations below describe the earlier 14:23 check and are retained as history.

At **14:23:07.719 UTC**, a fresh authenticated read through the pinned official
Devvit client confirmed that **0.0.1.30** remains READY, private and actively
installed in `r/riddle_quest_dev`. Its provider version and installation IDs
match the previously verified candidate. The sanitized provider response is
recorded in [the accompanying JSON](reddit-live-readiness-2026-11-29.json).

The normalized `roobsworld.com` fetch-domain request is still **PENDING**, last
updated **04:06:29.806 UTC**. The prior Cloud Functions domain remains DENIED.
The authenticated browser independently displayed **Pending** for
`roobsworld.com` in [Developer Settings](https://developers.reddit.com/apps/riddle-quest/developer-settings).
Payments remain **Not eligible** and are disabled in the manifest.

The [Review Status page](https://developers.reddit.com/apps/riddle-quest/review-status)
listed version **0.0.1.30** as **Private / Playtest**, with one installation.
The selected older stable **0.0.1** was **Ready to submit**, not approved.
Neither row establishes public publication of the current build.

## Current checks

- The existing unsigned hosted-gateway check passed: the configured route is
  live and rejects requests without a signature. This does not establish that
  Devvit may call it or that authenticated startup succeeds.
- Active contract validation still reports
  `missing-reddit-contract-fixtures:auth,realtime`. Required contract types are
  auth, post-entry and realtime; the retained post-entry evidence belongs to the
  earlier private candidate.
- No game rebuild, upload, installation change, publication, duplicate domain
  request, test suite or browser test harness was performed during this check.
- The latest observed startup failure remains the earlier version-30
  `domain-not-allowed` rejection recorded in the
  [exact deployment evidence](reddit-private-version-30-2026-11-29.md). No fresh
  successful signed-in startup is claimed.

## Next release step

Reddit must approve the already-submitted domain exception before successful
signed-in startup can be verified. After that, capture successful exact-candidate
auth/realtime contracts and the remaining hosted role/device acceptance.
A separately authorized public-review submission can be requested earlier via
the guarded `submit-review` action with this limitation disclosed; it does not
establish live visibility or remove Reddit's approval requirement. Keep the existing Firebase authority
and same-origin browser boundary; do not substitute an unapproved host or treat
private installation as public acceptance.

The current [HTTP Fetch documentation](https://developers.reddit.com/docs/versioned_docs/version-0.15/capabilities/server/http-fetch)
states that configured domains are submitted on upload/playtest and reviewed by
Reddit. Its 1–2 business-day estimate is not an approval guarantee. The
[launch guide](https://developers.reddit.com/docs/versioned_docs/version-0.15/guides/launch/launch-guide)
requires a stable publish submission for each version intended for launch.
