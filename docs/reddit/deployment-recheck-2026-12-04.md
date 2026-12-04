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
versions. The prior owner-console **In Review** observation is historical:
the authenticated review console was unavailable in this session, and the
previously employee-restricted CLI review endpoint was not retried. The domain
decision does not establish the separate app-review decision.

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

The next step is to inspect the existing owner-console review feedback and
obtain Reddit's decision on whether the documented shared-backend requirement
can qualify for an exception. The permitted architecture still requires the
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
