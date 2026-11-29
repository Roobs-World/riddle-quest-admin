# Reddit gateway routing repair — 29 November 2026

The live gateway check failed with **HTTP 308**: `www.roobsworld.com` redirected signed game endpoints to the apex domain. The Devvit transport correctly refused redirects. A direct unsigned request to the existing apex handler returned **401 JSON `signature-required`**, establishing that the handler remained available.

The portfolio's canonical-host redirect in `next.config.js` covered every path. The Vercel domain itself had no redirect configured. Its local checkout contained unrelated uncommitted work, so it was not rebuilt or deployed for this repair.

Under the owner's explicit request to make the Reddit deployment live, one narrow [project routing rule](../../../platforms/web/reddit/deployment/gateway-route.json) was staged, read back, then promoted at **03:29:56.657 UTC**. It matches only POST requests on `www.roobsworld.com` to the four existing gateway paths, rewriting internally to their existing apex handlers. It does not enable a browser-to-Firebase connection, change Devvit's one-host permission, weaken redirect rejection or alter Firebase code/configuration.

| Deployment evidence | Value |
| --- | --- |
| Vercel project | `portfolio`, `prj_ePBIvzdYBmEXARehORy9MExKUlRQ` |
| Rule | `77e0cd56-d1ff-4f97-b667-6b8c0d0ed704` |
| Promoted routing version | `a88196a6-fbfc-4977-8611-c22600190915` |
| Existing website deployment | `dpl_4Dq1jtaaeDmg1YcLT4phQWXa81aG`, READY; no application redeployment |
| Fresh route readback | Enabled, `staged:false`; the existing unrelated Android-build redirect remains present |

`pnpm --filter @riddle-quest/reddit-app check:hosted-gateway` then passed. Separate unsigned POST probes of `exchangeRedditIdentity`, `deleteRedditAccount`, `redditStorage` and `redditGameplay` each returned **401**, `application/json`, `{"ok":false,"error":"signature-required"}`, and no Location header. The website homepage retained its **308** redirect to `https://roobsworld.com/`.

These checks establish routing and unsigned-request rejection. They do not establish Reddit's external-fetch approval, valid signed forwarding, authenticated gameplay or public game availability; those require the hosted candidate. No credentials, player records or signed assertions were sent by these probes.

The [Vercel routing API](https://vercel.com/docs/rest-api/project-routes/add-a-routing-rule) supports staged route changes and version promotion. Future site maintenance must retain this API exception. Rollback should disable only this rule through a new reviewed routing version, preserving the unrelated existing rule; rollback would restore the game gateway's known redirect failure.
