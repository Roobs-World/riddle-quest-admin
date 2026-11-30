# Reddit API and Google ads audit — 30 November 2026

The owner requested maximum useful Devvit integration and Google ads on the
`reddit` branch. This audit checked the installed **0.15.4** contracts, their
actual game consumers and the official platform requirements.

## Google ads availability

Google ads are **not being served** by this Reddit build. The standard Devvit Web
runtime does not support this integration:

- [Devvit Web limitations](https://developers.reddit.com/docs/capabilities/devvit-web/devvit_web_overview)
  restrict browser requests to the app's webview domain. Server HTTP domain
  approval does not permit external browser scripts or ad requests.
- [Google's H5 implementation](https://developers.google.com/ad-placement/docs/example)
  loads `adsbygoogle.js` from `pagead2.googlesyndication.com`. Its
  [game structure guide](https://developers.google.com/ad-placement/docs/html5-game-structure)
  places the tag and Ad Placement calls in the same document as the game.
  Proxying ad traffic through the game server is not the documented integration.
- [Reddit Developer Terms, section 4.1](https://redditinc.com/policies/developer-terms)
  require express permission or written approval for commercial use outside
  expressly permitted programs. No Google-ad exception for this app is established.
  [Devvit Rules](https://developers.reddit.com/docs/devvit_rules) likewise require
  written approval for exceptions.
- Installed `@devvit/client/effects/ad-payload.d.ts` describes `getAdPayload()` as
  promoted-post rendering metadata. It does not request ads, display placements,
  confirm completion or award rewards. No publisher banner, interstitial or
  rewarded-ad serving method exists in the inspected client exports.

A future Google integration needs both Reddit's written approval and a supported
hosting/network or native bridge contract. It also needs Google H5 Games Ads
access and a real publisher property. Native WebView integration is controlled
by Reddit's host app. [Google registration requirements](https://developers.google.com/ad-placement/docs/signup)
do not remove Reddit's runtime restrictions. No placeholder ad IDs, fake reward
callbacks, external scripts or network bypasses were added.

Reddit Gold remains the implemented, approval-gated purchase route. The
[Developer Funds program](https://support.reddithelp.com/hc/en-us/articles/50860336905108-Reddit-Developer-Funds-H2-2026-Terms)
is another documented route subject to current eligibility; this audit does not
claim enrollment, eligibility or earnings.

## Useful API coverage and improvements

Already wired: trusted Reddit identity, explicit login, inline/expanded launch,
native navigation and sharing, validated incoming invitations, native toasts,
realtime subscriptions and sends, installation Redis coordination, canonical
posts, installation/upgrade triggers, server settings, fixed signed gateway
requests, and gated native product/order/fulfillment/refund APIs. See the
[complete inventory](reddit-api-integration-2026-11-29.md).

This follow-up addresses concrete consumers rather than adding unused SDK calls:

1. Keep existing native Return to post/community controls available in expanded
   loading and startup-error states. Their lifetime, trusted-click and save
   checks still apply.
2. Add fixed Privacy navigation alongside Terms using native `navigateTo` and
   a label translated in all 16 locales and save-before-navigation behavior.
3. Publish the existing generic realtime invalidation after successful live-join
   retirement. A `superseded` acknowledgement does not trigger it. Polling and
   authoritative backend reads remain in place; no player or ticket data enters
   the public signal.
4. Reuse one native settings snapshot within each request to avoid repeated
   `settings.get()` calls, each of which performs a remote `getAll()` in this SDK.
   Secrets are never cached across requests or installations.
5. Correct the monetization audit so an explicitly disabled, unregistered Gold
   deployment is valid. Enabling payments still requires the exact catalog and
   fulfillment/refund endpoints. A build check must not force unapproved purchases
   to be enabled.

Native forms, media uploads, scheduled posts, moderation and extra account reads
have no missing game consumer identified in this audit. Notifications and
Journeys require separate provider access and integration ownership. They are
not enabled merely to increase API coverage. The existing Firebase account,
save and economy authority remains authoritative.

## Verification and deployment scope

`pnpm build:reddit` passed shared/client/server type checks, all 16 locales,
licenses, target boundaries, the client artifact audit and Devvit package
validation. The output contains 430 client files / 3.98 MB with 0.66 MB initial
resources; the complete package contains 431 regular files / 7.68 MiB.
`pnpm check:monetization`, `pnpm check:reddit-docs` and `git diff --check` passed.
Independent code review found no blockers in the request-local settings,
retirement notification and monetization changes.

Focused regression cases were added for retirement acknowledgements and native
Privacy navigation. No tests or browser harnesses ran, in accordance with the
repository's explicit-test-request requirement. Successful gameplay and device
acceptance remain unverified.

Build log: `/tmp/rq-reddit-api-ads-build-2026-11-30.log`, SHA-256
`2de4e5f6a60ff692d3717b05f771e763418ccafcec185146e64163e1dbe230fb`.
These changes shipped in stable **0.0.3**, submitted for Public review on
30 November from clean source `f83d52a8acb0e36f3f4d6ec2c31106a585e3cf7e`.
The owner dashboard shows **In Review**, requested visibility **Public**, and
actual visibility **Private**. Both `r/riddle_quest_dev` and `r/RiddleQuestGame`
were upgraded. Primary exact verification passed at **00:19:53.860 UTC**, matching
the server and all 430 hosted client files. The second community passed the
same exact verification at **00:20:46.348 UTC**. See the [0.0.3 release evidence](evidence/reddit-public-review-0.0.3-2026-11-30.md).

The ordinary expanded launch in `r/RiddleQuestGame` still showed **Could not
connect**. Return to post and the About/Legal menu with Privacy were visible,
and Return to post worked. Privacy navigation and successful gameplay were not
verified. The backend-domain request remained **PENDING** at **00:20:47.587 UTC**;
payments, notifications and Google ads remain disabled. Deployment and review
submission do not establish public availability or ad delivery. The earlier
`0.0.2` review evidence remains historical; it predates these changes.
