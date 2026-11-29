# Reddit public-review submission 0.0.2 — 29 November 2026

Stable version **0.0.2** was submitted for **Public** visibility under the owner's
explicit publication authorization. The authenticated owner
[Review Status page](https://developers.reddit.com/apps/riddle-quest/review-status)
shows **In Review** and “Your submission is waiting for the app review team.”
The version's actual visibility remains **Private**. This is a confirmed review
submission, not a live public release.

## Submission and validation

The guarded `submit-review` action used pinned Devvit CLI 0.15.4 to upload the
immutable candidate and its reviewed source, then request public review. The
compiled CUSTOM_POST capability requires Reddit review. The command completed
successfully; its immutable attempt and outcome remain in the private release
journal. This version must not be submitted again.

The separate action preserves source/artifact binding, owner and policy checks,
disabled payments, capability inspection and duplicate-attempt protection. It
does not claim full launch acceptance. The existing `publish` action still
requires that acceptance. The uploaded README discloses the pending fetch-domain
exception and resulting signed-in startup limitation.

The clean-source production build passed shared/client/server types, target
boundaries, license and locale audits, and client/package validation. It contains
431 regular package files / 7.68 MiB, including 430 client files / 3.98 MB and
0.66 MB of initial resources. Syntax and whitespace checks and focused source
review passed. No test suite or browser test harness ran for this submission.

The official CLI completed the source upload, and exact-version readback reports
a source archive key. The source archive was not independently downloaded and
hashed; no remote source-byte proof is claimed.

## Exact installed runtime

The official CLI upgraded the existing private `r/riddle_quest_dev` installation
to **0.0.2**. An ordinary browser observation of the existing
[canonical post](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/)
at **14:45:04.406 UTC** showed
`https://riddle-quest-jkd778-0-0-2-webview.devvit.net/splash.html`.
That same post previously served version `0.0.1.30`; no duplicate post was created.

Fresh provider readback confirmed the exact active installation at
**14:45:07.801 UTC**. At **14:45:38.859 UTC**, verification accepted the exact
remote server and all **430 hosted client files** against the retained candidate,
including normal CLI HTML injection. All 430 app-media signatures also matched.
The transport receipt's `accepted` status means byte verification succeeded; it
does not mean Reddit approved the app or that signed-in gameplay passed.

| Binding | Value |
| --- | --- |
| Source commit | `bdbbff23697276c3188ea1944543c27c579ab110` |
| ZIP SHA-256 | `d5cc48425b2f588e42f1790617e0f513c91472458d49222ee26e3b2adaff8547` |
| ZIP size / entries | 3,292,069 bytes / 440 |
| Provider version ID | `3108c423-3fa8-4879-b991-90bfd10bd4d6` |
| Installation ID | `bcf45ba7-96e4-4e0e-97e4-89b769d1b38b` |
| Server SHA-256 | `b77f7db22836c5d42f5a63c3bd2f7c858b8d14b5c376965999019fcf366ce2fd` |
| Client manifest SHA-256 | `1be7a9f9c9143f317a380b7dcd09db9a2f5d5004f7af4dbbb3595e167603cdba` |

The [sanitized record](reddit-public-review-0.0.2-2026-11-29.json) retains the
observation, remote identifiers and receipt hash. Original attempt, outcome,
host observation and verification records remain under
`platforms/web/reddit/build/.reddit-release-receipts/`.

## Remaining release requirements

- Reddit's review decision and actual public visibility are pending.
- At **14:41:26.682 UTC**, the normalized `roobsworld.com` fetch request remained
  **PENDING**, last updated **04:06:29.806 UTC**. The configured server destination
  remains `www.roobsworld.com`. The historical Cloud Functions domain is denied.
- Successful signed-in gameplay, exact-candidate auth/realtime contracts and
  remaining role/device acceptance are unproven. The last expanded-game failure
  is the version-30 `domain-not-allowed` rejection documented in the
  [previous deployment evidence](reddit-private-version-30-2026-11-29.md).
  This submission observed the new splash and verified bytes; it did not repeat
  or claim successful expanded gameplay.
- Payments and notifications remain disabled. Firebase authority and the browser's
  same-origin boundary are preserved.

This record supersedes the current-state summary in the earlier
[14:23 live-readiness check](reddit-live-readiness-2026-11-29.md), whose timestamped
observations remain valid history.

## Follow-up at 16:09 UTC

The authenticated provider readback at **16:09:53.216 UTC** confirmed the same
version ID, READY build, PRIVATE visibility and active exact-version installation
in `r/riddle_quest_dev`. The `roobsworld.com` request remained PENDING with its
original update timestamp. Refreshing the owner Review Status page still showed
**In Review**, requested **Public**, and one installation. No reviewer feedback
or additional owner publishing action was shown. No upload, installation or
publication mutation was performed in this check.

The official [launch guide](https://developers.reddit.com/docs/versioned_docs/version-0.15/guides/launch/launch-guide)
states that approval of a public submission makes it appear in the Apps
Directory. Do not resubmit `0.0.2` or upload another version just to poll review.
On approval, verify the exact version's actual visibility and configured fetch
permission, then complete signed-in gameplay and remaining hosted acceptance
before upgrading the intended public community. The existing private runtime
proof alone does not establish those journeys.
