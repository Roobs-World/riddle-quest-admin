# Reddit deployment recheck — 4 December 2026

Reddit denied the configured backend-domain exception. At **09:43:16.426 UTC**,
the authenticated, pinned Devvit 0.15.4 client reported `roobsworld.com` as
**DENIED**, with the provider's decision timestamp **30 November 2026 at
22:02:26.035 UTC**. This supersedes the earlier pending-domain observations.
The older Cloud Functions-host request also remains denied. The
[sanitized provider readback](evidence/deployment-recheck-2026-12-04.json)
retains both decisions without reviewer or account details.

The configured hostname remains `www.roobsworld.com`. The installed official
CLI normalizes it to `roobsworld.com`, so the denial applies to the actual
configured route; this is not a missing `www` request. No hostname or network
boundary was changed.

Stable **0.0.3**, provider version `faae11c5-10e8-4c50-ab64-645751158f29`, still
has private visibility and build status `1`. The app still has 34 uploaded
versions. The initial morning check could not reopen the authenticated review
console; the later observations below now supersede the historical **In Review**
status. The previously employee-restricted CLI review endpoint was not retried.

## Owner-console decision and stale-page reconciliation

Around **10:34 UTC**, the release coordinator reloaded the authenticated
[Developer Settings](https://developers.reddit.com/apps/riddle-quest/developer-settings)
page with the browser cache ignored. Both backend domains showed **Rejected**;
the `roobsworld.com` decision was labelled three days old. Payments still showed
**Not eligible**. The earlier already-open page had displayed Pending; after
reload, the UI and official API agree.

At **10:33:46.370 UTC**, a separate fresh official CLI read returned status
`2` for `roobsworld.com`, with the same November 30 decision timestamp. The
installed official Devvit 0.15.4 `FetchDomainRequestStatus` enum independently
confirms `PENDING = 0`, `APPROVED = 1` and `DENIED = 2`. The denial was not a
misinterpretation of an app-review enum or a missing `www` request.

The refreshed [Review Status](https://developers.reddit.com/apps/riddle-quest/review-status)
page shows version **0.0.3** in **Changes requested**. Its history row says
**Private / Rejected**, with Public requested and submission dated November 30.
Feedback dated **1 December 2026** is categorised **Not Ready For Review**: the
reviewer says the app was submitted before it was ready and points to the local
development command before another submission. This does not diagnose a specific
technical defect or establish that the domain denial was the reviewer's sole
reason. Public API **0.15.4** is shown; the console also advertises Devvit
**0.15.6** as available. No dependency update was performed.

The sanitized JSON preserves the initial unavailable review readback and adds
the later owner-console result, the API enum check and a hash of the retained
review snapshot. Browser observation times are recorded to minute precision.

## Remaining release requirements

Reddit's current [HTTP Fetch Policy](https://developers.reddit.com/docs/capabilities/server/http-fetch-policy),
read on 4 December, limits personal-domain use and requests a detailed
unsupported-capability justification. Limited cloud-provider exceptions also
require an unsupported capability and compliance with the provider's data
rules. The [HTTP Fetch guide](https://developers.reddit.com/docs/capabilities/server/http-fetch)
confirms that Reddit administrators decide domain requests. The existing
uploaded README already describes the fixed signed endpoints, shared Firebase
authority, transmitted data and requested exception. The readback supplies no
reason text for this denial; the general policy is context, not a confirmed
explanation for the decision.

The next steps are to resolve whether the documented shared-backend requirement
can qualify for an exception and address the observed readiness feedback before
submitting another version. Successful signed-in gameplay and the remaining
hosted acceptance must be established after permission is available.
The permitted architecture still requires the
existing Firebase authority, same-origin browser `/api/*` traffic and a single
approved server destination. A replacement host, client-side Firebase SDK or
canonical Devvit Redis economy would not resolve this decision within the
authorized design. An unchanged upload would add a version without resolving
the blocker, so no upload, duplicate review request or publication was made.

The [0.0.3 exact-runtime evidence](evidence/reddit-public-review-0.0.3-2026-11-30.md)
remains the historical installed-candidate record. Successful signed-in gameplay,
remaining hosted/device acceptance and public availability are not established.
Payments, notifications and ads remain disabled. No tests, browser harnesses,
game builds, backend deployments or provider messages ran during this recheck.
