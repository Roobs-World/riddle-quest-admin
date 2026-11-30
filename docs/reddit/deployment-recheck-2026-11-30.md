# Reddit deployment recheck — 30 November 2026

The authenticated, pinned Devvit 0.15.4 CLI still identifies stable version **0.0.3**, provider version `faae11c5-10e8-4c50-ab64-645751158f29`, as private. The `roobsworld.com` HTTP-fetch request remains **PENDING**. Its last provider update is 29 November at 04:06:29 UTC. The older Cloud Functions-host request remains denied. See the [fresh provider readback](evidence/deployment-recheck-2026-11-30.json).

The previous owner-console observation of **In Review** remains historical; it was not freshly reverified. The official CLI publish-request read endpoint returned `permission_denied` with “You must be an employee to hit this endpoint.” That endpoint was not retried through another identity. Available browser surfaces were unavailable, so no owner-console status was inferred from the API limitation.

No new version, duplicate review submission or publication was performed. A new upload would not resolve Reddit's pending domain decision. The existing [0.0.3 review and exact-byte evidence](evidence/reddit-public-review-0.0.3-2026-11-30.md) remains the deployed-candidate record; authenticated gameplay and public availability are still unverified.

The next actionable release dependency is Reddit's decision on the configured HTTP-fetch domain and app review. Once approved, verify the existing installed candidate's signed-in gameplay and remaining role/device acceptance before claiming a public release. Payments, notifications and ads remain disabled. No tests, browser harnesses or game builds ran for this recheck.
