# Facebook connected-device follow-up — 29 November 2026

The connected Samsung Galaxy S22 (SM-S901U), Android 16/API 36, ran the ordinary Production 29 game. This follow-up is **partial**: input stopped after the foreground unexpectedly changed to an existing Chrome page, and the owner was asked whether the phone was free to continue. The cause was not established and is not recorded as a game defect.

| Check | Observed result |
| --- | --- |
| Production identity | At 04:25:50 UTC, rendered SDK Info showed version 29 and bundle `30115973488010814`. |
| Launch and existing save | At 04:26:38 UTC, Let's Play restored PRETZEL / 1,705 coins. |
| Touch and backspace | Entered PREX and removed X with the visible Backspace key. |
| Background and return | Android Home → Recents → Facebook preserved PRE and 1,705 coins at 04:28:18 UTC. |
| Completed round | Normal PRETZEL submission produced NICE JOB, acknowledged +25 coins, and 1,730 balance at 04:28:38 UTC. |
| Share cancellation | Around 04:29 UTC, Share opened the native Facebook feed share sheet. Close returned to the same results and balance without sending or selecting recipients. |

The host's developer IGD control overlapped the center of Backspace. Closing its popup normally and using the upper part of Backspace allowed the input check. No SDK/debug setting changed.

Settings, Profile, Help, reversible preferences, current banner/rewarded/interstitial behavior, and final Quit/relaunch of the new progress remain **pending**. The earlier [Production 29 Android check](facebook-android-production-version-29-2026-11-29.md) retains its own launch/save/banner observations; those are not new passes for this follow-up. Raw device captures remain temporary private evidence and are not committed.

The [sanitized record](facebook-connected-device-followup-2026-11-29.json) preserves the individual observations. No purchases, ad CTA clicks, social sends, deletion, security changes, SDK injection, build, upload or backend changes occurred. This role-account check does not establish public availability; [Meta review remains pending](facebook-owner-app-review-pending-2026-11-29.md).
