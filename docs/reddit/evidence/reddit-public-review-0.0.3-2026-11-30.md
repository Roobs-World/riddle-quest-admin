# Reddit public-review update 0.0.3 — 30 November 2026

The owner approved the updated release. Stable **0.0.3** was submitted once
through the guarded public-review command and installed in the existing
`r/riddle_quest_dev` and `r/RiddleQuestGame` installations. The refreshed owner
[Review Status page](https://developers.reddit.com/apps/riddle-quest/review-status)
confirms **In Review**, requested visibility **Public**, actual visibility
**Private**, and submission on November 30. Approval and public availability are
not established.

## Changes and build

This version contains the [API follow-up](../reddit-api-ads-audit-2026-11-30.md):
native navigation during startup failures, translated Privacy navigation,
realtime invalidation after acknowledged race retirement, request-local native
settings reuse and the corrected free-play monetization check. Google ads,
payments and notifications remain disabled.

The clean-source release build passed shared/client/server types, 16-locale
validation, licenses, platform boundaries, client artifact and package checks.
There are 430 client files / 3.98 MB with 0.66 MB initial resources, and 431 regular
package files / 7.68 MiB. Independent source review found no release blocker or
credential patterns in the 1,633 selected regular review-source files. Firebase
backend/configuration and provider-server modules were not changed or exported.
No test suite or browser harness ran for this release.

The official CLI source upload succeeded, and remote metadata contains a source
archive key. The source archive was not independently downloaded and hashed.

## Exact runtime proof

Both existing canonical posts displayed their version-0.0.3 splash iframe after
the installation upgrades. The retained observations include their previous
0.0.2 frames and preserve the same post URLs:

| Community | Canonical post | Observed iframe origin | Exact proof completed |
| --- | --- | --- | --- |
| `riddle_quest_dev` | [Play Riddle Quest](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/) | `https://riddle-quest-jkd778-0-0-3-webview.devvit.net` | 00:19:53.860 UTC |
| `RiddleQuestGame` | [Play Riddle Quest](https://www.reddit.com/r/RiddleQuestGame/comments/1vtvo0g/play_riddle_quest/) | `https://riddle-quest-jkcqr9-0-0-3-webview.devvit.net` | 00:20:46.348 UTC |

For each community, verification revalidated the immutable stage and pinned CLI,
confirmed the exact active provider installation, and compared the remote server
plus all **430 hosted client files** against the candidate. All 430 app-media
signatures also matched. Receipt acceptance means runtime byte identity; it does
not mean approval or successful gameplay.

| Binding | Value |
| --- | --- |
| Source commit | `f83d52a8acb0e36f3f4d6ec2c31106a585e3cf7e` |
| ZIP SHA-256 | `09471f8fc334c154a44ece17f39f8fb34514f049b59b2e82223150144ee92c34` |
| ZIP size / entries | 3,293,168 bytes / 440 |
| Provider version ID | `faae11c5-10e8-4c50-ab64-645751158f29` |
| Server SHA-256 | `487d564bc58ecc644932a2c7180f3679e42d0eba2fff656438d56ffe94319a41` |
| Client manifest SHA-256 | `2f99302a684259cde247e8183bdff0c868b07f4a10307c43d4ab068ce7444783` |

The [sanitized JSON](reddit-public-review-0.0.3-2026-11-30.json) records both
installation IDs, observations and receipt hashes. Original immutable attempt,
outcome and runtime proofs remain under
`platforms/web/reddit/build/.reddit-release-receipts/`. Build log:
`/tmp/rq-reddit-release-0.0.3-2026-11-30.log`, SHA-256
`d2221a4528b0968573f3174080f94335fa28d542f706628629f0cebec3fd0cb9`.

## Observed behavior and remaining gates

Ordinary desktop browser use of the upgraded `RiddleQuestGame` post opened its
new `game.html`. It still displayed **Could not connect**. The new Return to post
control remained visible; About / Legal displayed Community, Terms of Use and
Privacy Policy. Selecting Return to post successfully restored the inline splash.
This is a limited navigation observation, not full gameplay or physical-device
acceptance.

At **00:20:47.587 UTC**, the configured `www.roobsworld.com` host's normalized
`roobsworld.com` request remained **PENDING**, unchanged since November 29 at
04:06:29.806 UTC. No successful signed-in gameplay, auth/realtime contracts or
remaining role/device acceptance is claimed. The prior deployment environment
was not changed. Reddit's review decision and backend permission are external
requirements; the owner's approval does not grant either. Google ads remain
unsupported in the standard Devvit Web runtime.
