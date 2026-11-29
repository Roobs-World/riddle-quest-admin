# Reddit domain review readiness — 29 November 2026

At **11:50:23.235 UTC**, the official Devvit API still reported
`roobsworld.com` PENDING, last updated **04:06:29.806 UTC**. Private version
**0.0.1.29** remained READY and actively installed in `riddle_quest_dev`.
The previous Cloud Functions host remained DENIED. No new upload or publication
was performed during this follow-up.

## Host normalization and reporting correction

The configured destination is `www.roobsworld.com`. Pinned Devvit 0.15.4's
`@devvit/shared-types/fetch-domains.js` explicitly removes a leading `www.` in
`normalizeDomains`. Its build pack calls that function when constructing
`requestedFetchDomains` from `devvit.json`. Therefore the provider's
`roobsworld.com` request is the expected normalized name, not a missing separate
request for `www.roobsworld.com`.

The local release account report incorrectly compared these strings directly
and displayed `NOT_REPORTED`. It now loads the normalizer from the same pinned
build-pack dependency, preserves the configured host, and records the normalized
requested host separately. A read-only account preflight at
**11:52:52.889 UTC** returned:

```json
{"domain":"www.roobsworld.com","requestedDomain":"roobsworld.com","status":"PENDING"}
```

Version 30 was used only as an unused-version argument to that read-only
preflight. No version, attempt or upload was created or reserved. Historical
receipts remain unchanged. Destinations, permissions, runtime behavior and
publication gates are unchanged. Syntax and whitespace checks pass; no test
suite was run.

## Submitted review information

The official exact-version API returned the uploaded version 29 README (7,660
characters). It contains the Fetch Domains section, exact configured hostname,
requested-exception justification, fixed endpoint scope, declaration of Reddit
user data transmission, and privacy link. The configured app name and description
refer to Riddle Quest. The app's policy URLs are:

- `https://roobsworld.com/riddle-quest/terms`
- `https://roobsworld.com/privacy`

Read-only GET checks at **11:52:35.654 UTC** and **11:52:35.950 UTC**, respectively,
returned HTTP 200 HTML at those exact URLs. Both returned pages mention Reddit
and Riddle Quest. This is availability and coverage evidence, not a legal or
provider-policy approval.

Reddit's [HTTP Fetch documentation](https://developers.reddit.com/docs/versioned_docs/version-0.15/capabilities/server/http-fetch)
states that upload/playtest submits configured domains for review, and that
Reddit administrators decide approval. Most requests are reviewed in 1–2
business days; this is an estimate, not a guaranteed decision time. The
[Fetch Policy](https://developers.reddit.com/docs/versioned_docs/version-0.15/capabilities/server/http-fetch-policy)
requires detailed justification for personal-domain exceptions. The uploaded
README already supplies the request; it has not been approved.

The next external prerequisite is Reddit's domain decision. The previously
observed `domain-not-allowed` startup rejection, missing successful auth/realtime
contracts, and remaining hosted acceptance still prevent public release.
No extra review message, duplicate submission, replacement hostname or approval
bypass was used.
