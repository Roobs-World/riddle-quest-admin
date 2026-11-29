# RiddleQuestGame deployment 0.0.2 — 29 November 2026

The existing `r/RiddleQuestGame` installation was upgraded from **0.0.1.20** to
the already-submitted **0.0.2** candidate. Both `r/RiddleQuestGame` and
`r/riddle_quest_dev` now run that exact version. This updates the deployed build;
it does not establish public app approval or successful signed-in gameplay.

## Installation and post continuity

The authenticated official API confirmed that the release account moderates the
public `RiddleQuestGame` community. Before the upgrade, its complete post inventory
contained only [Play Riddle Quest](https://www.reddit.com/r/RiddleQuestGame/comments/1vtvo0g/play_riddle_quest/),
`t3_1vtvo0g`. At **16:10:40.120 UTC**, an ordinary browser observation showed
`https://riddle-quest-jkcqr9-0-0-1-20-webview.devvit.net/splash.html` on that post.
The old expanded game displayed **Could not connect**.

The pinned official CLI completed this command once, with exit code 0:

```bash
pnpm --dir platforms/web/reddit exec devvit install RiddleQuestGame riddle-quest@0.0.2
```

At **16:12:29.634 UTC**, the same post displayed
`https://riddle-quest-jkcqr9-0-0-2-webview.devvit.net/splash.html`.
Provider readback at **16:12:30.114 UTC** confirmed the existing installation
`bf9679a0-5761-4e16-b36e-7c30e697ea81` actively running version ID
`3108c423-3fa8-4879-b991-90bfd10bd4d6`, READY/private. The complete post inventory
still contained only `t3_1vtvo0g`; no duplicate post was observed. The development
community remained on 0.0.2. No settings or account/economy migration was performed;
the existing global deployment environment remains **sandbox**.

## Exact hosted artifact verification

At **16:15:08.425 UTC**, an additional-community verification accepted the remote
server, all **430 hosted client files**, and all **430 app-media signatures**
against the retained submitted candidate. It revalidated the immutable stage,
source/archive/manifest bindings and pinned toolchain, then checked the exact
active community installation and observed iframe origin. Normal CLI HTML
injection is included in the comparison.

An initial read-only comparison received HTTP 503 for
`assets/aboutLegal-Dbpqc23F.js`. A second complete read-only comparison passed;
the installation and review submission were not repeated.

| Binding | Value |
| --- | --- |
| Source commit | `bdbbff23697276c3188ea1944543c27c579ab110` |
| Candidate ZIP SHA-256 | `d5cc48425b2f588e42f1790617e0f513c91472458d49222ee26e3b2adaff8547` |
| Server SHA-256 | `b77f7db22836c5d42f5a63c3bd2f7c858b8d14b5c376965999019fcf366ce2fd` |
| Client manifest SHA-256 | `1be7a9f9c9143f317a380b7dcd09db9a2f5d5004f7af4dbbb3595e167603cdba` |
| Community verification receipt SHA-256 | `c40af78c38affa1ef3d8349df1d1c3e343595633756beec7399c88a0f0081770` |

Private evidence is retained under
`platforms/web/reddit/build/.reddit-release-receipts/` as
`host-observation-riddlequestgame-0.0.2.json` and
`community-verified-riddlequestgame-0.0.2-2026-11-29.json`.
The original accepted transmission receipt remains unchanged. No rebuild,
new upload, duplicate review submission, test suite or browser harness ran.

## Remaining release gates

The refreshed owner [Review Status page](https://developers.reddit.com/apps/riddle-quest/review-status)
showed **0.0.2 — Private / In Review**, requested visibility **Public**, and
**two installations**. Provider readback at **16:12:30.114 UTC** still reported
`roobsworld.com` as **PENDING**, unchanged since **04:06:29.806 UTC**.

Opening the upgraded post's `/game.html` still displayed **Could not connect**.
This is a new observation of version 0.0.2, not successful gameplay acceptance or
a fresh structured server-cause diagnosis. The prior `domain-not-allowed` server
diagnosis remains in the [version 30 evidence](reddit-private-version-30-2026-11-29.md).
Public review, domain permission, production-environment readiness, exact-candidate
auth/realtime contracts and remaining role/device acceptance are still required.
Payments and notifications remain disabled.
