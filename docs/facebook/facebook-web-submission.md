# Riddle Quest — Facebook web submission packet

Prepared 29 November 2026 for **Facebook Instant Games on the web (`WEB`)**, app **1748953042991569**. This packet does **not** certify readiness or record review submission, Production promotion or publication.

Use this packet for the current submission task. The [API inventory and detailed journeys](facebook-api-submission-checklist-2026-11-27.md) remain technical references; the [earlier reviewer record](facebook-review-draft-2026-11-27.md) and [October launch checklist](facebook-launch-todo.md) retain their dated evidence. Historical Android diagnostics do not add a phone requirement to this WEB submission.

## Candidate

**Latest reconciled candidate: Testing version 28.** See its [immutable acceptance receipt](evidence/facebook-testing-version-28-2026-11-29.json). Later local changes are outside this receipt until separately built, uploaded and accepted.

| Identity | Value |
| --- | --- |
| Version / bundle | 28 / `30314469244823891` |
| Source commit | `354680fd8ad659c908df64bb35f91b548054457f` |
| Archive SHA-256 | `4a4a7b1c45b3ebb2712d9c4c6c97aa622889eb2eeb1af3af19fde965827ba15d` |
| Testing assignment | Exact bundle confirmed at 01:04:42.532 UTC on 29 November |
| Runtime verification | All 421 files matched at 01:14:54.444780 UTC; no separate dashboard processing field was read |

The previous ambiguous local handoff was reconciled without retransmission. Retained hosted observations establish exact WEB startup, rendered Activity profile overlays and their removal, positive community eligibility probes and normal Quit. They do not establish complete WEB acceptance, community follow/join completion or social delivery.

Use this identity in reviewer instructions and acceptance records until a later candidate is accepted. Test uploads are authorized; Production promotion, review submission and publication remain separate actions.

## Scope and feature claims

| Feature | Accurate submission claim |
| --- | --- |
| Classic and Daily puzzles | Written clues, letter entry, answer feedback, game rewards, hints, achievements and saved progress. No separate Riddle Quest password is required after Facebook supplies the game identity. |
| Multiplayer | Current controls include Play with friends, Find opponent, and eligible room/solo actions. Delivery, actual co-play and room joining require evidence separate from opening or cancelling a Facebook dialog. |
| Social and profile actions | Invite, result sharing, context challenges, community actions and Meta profile overlays depend on host support, eligibility and account policy. Retain game-profile and unavailable-action fallbacks; do not promise every action to every reviewer. |
| Ads | Eligible rewarded video offers another attempt; watching does not award coins. Interstitials and banners depend on provider support, configuration and authoritative entitlements. Historical desktop ads/save evidence does not certify all cases on a later candidate. |
| Purchases | Recorded deployed commerce is disabled. Seven catalog products do not establish usable checkout. Do not advertise coin purchases or Remove Interstitial Ads as available, or claim IAP readiness. |
| Notifications | Settings records consent with the existing notification manager, which owns content, scheduling and sending. The separate Messenger bot action is disabled by default and lacks provider prerequisites. Preference changes do not prove delivery. |
| Tournaments | Removed from current client scope by the owner. Tournament joining, private tournaments and tournament-dependent session scores are excluded. |
| Cross-play, cross-game switching and stored notification content | Four legacy/associated-app identity APIs, `switchGameAsync` and `createNEZPNotificationContentAsync` lack established product/authority contracts. They remain documented gaps, not enabled features or evidence of readiness. |

The API checklist inventories public methods; that inventory is distinct from Meta's submission prerequisites. Do not invent a second game, associated app, legacy-account migration or notification authority to fill a row. If a conditional feature is included in a later release, complete its applicable provider and acceptance requirements first.

The client and uploaded artifact use Facebook APIs without Jest gaming-platform integration. Firebase, its configuration and provider server modules remain preserved. Jest unit-test tooling is unrelated to the gaming platform.

## Reviewer instructions

Use the exact candidate above with these review procedures. They are not claims that every procedure has passed.

1. Open the Testing candidate for app **1748953042991569** using an authorized Facebook app-role account in a supported desktop Facebook browser host. Use the exact version and bundle in this packet. No separate game password or Facebook Login form is required.
2. Allow startup and saved-account restoration to finish. A new player completes the introduction. In Classic, read the clue, enter letters using the game keyboard or a supported physical keyboard, and submit. A correct answer displays the result and ordinary game reward. Select **Next Level**. Daily Challenge is available from the mode controls.
3. Record progress and coins, open **Settings**, and use **Quit game**. Launch the same Testing candidate and confirm acknowledged progress and balance return without an extra reward. Check a supported preference separately. Sound follows the game's startup-unmute behavior.
4. Open **Profile** and **Multiplayer**. Meta profile surfaces and social actions appear only when supported and eligible. Open an available **Play with friends**, **Invite** or **Share** dialog, then cancel. The game must recover without sending anything or awarding a reward. Successful invitation delivery and shared-context play require consenting participants and a separately scoped check.
5. In Settings, open **Privacy Policy** and **Terms of Use**. Check the Riddle Quest destinations and return. Verify controls respond, then confirm a newly accepted result survives Quit and relaunch. Background and restore the browser and check that gameplay and input recover.
6. When eligible, exhausting ordinary attempts offers **Watch an ad for another attempt**. Complete the provider video and return to the puzzle; continuation awards no coins. Interstitials may appear at eligible completed-level boundaries. Optional banners use reserved space on eligible static screens and must not obstruct controls or gameplay. Provider availability and account entitlements affect ad availability.
7. Purchases are unavailable in the recorded configuration. Tournaments are excluded. Notification preferences are separate from Messenger permission and delivery. Support is **grindheadgames@gmail.com**; [Privacy Policy](https://roobsworld.com/riddle-quest/privacy) and [Terms](https://roobsworld.com/riddle-quest/terms) identify the game.

For internal acceptance, record host, candidate identity, account eligibility, expected result and observed result. Keep unavailable, cancelled, failed and completed outcomes distinct. Remaining checks include new-progress persistence, genuine hidden/resume, profile overlays, enabled social delivery/co-play, applicable ad failures and entitlement suppression, deletion and account isolation. Use a disposable authorized account for destructive account checks. This document does not independently authorize test execution, messages, purchases, refunds or deletion.

## Listing copy

Prepared text for review; it is not claimed as saved in Meta.

**Title:** Riddle Quest

**Short description:** Solve riddles, find the word, and take on a new Daily Challenge.

**Description:** Riddle Quest combines written clues with letter-by-letter answer entry and colour feedback. Solve Classic puzzles and Daily Challenges, earn in-game coins through play, use hints and build your collection of achievements. Your game account keeps your progress so you can return to the next puzzle. Supported Facebook hosts also offer optional friend and sharing features. Eligible players may choose a rewarded ad for another attempt, and other advertisements may appear. Optional purchases are not available in the current candidate. Intended for eligible players aged 13 and above, subject to higher platform or local age requirements.

**Publisher:** Roobs World / Roobs World Limited. **Category:** Trivia & Word. **Website:** https://roobsworld.com. **Support:** grindheadgames@gmail.com. Verify these saved fields before submission.

## Existing submission media

The [media preparation record](assets/README.md) records Meta acceptance of all required images and the preview. Local dimensions and video metadata were rechecked on 29 November; no new media was created. Confirm the current dashboard retains these assets. The preview is genuine earlier hosted gameplay, not current-candidate acceptance evidence.

| File | Format |
| --- | --- |
| [App icon](assets/icon-1024.png) | PNG, 1024 × 1024 |
| [Small icon](assets/icon-16.png) | PNG, 16 × 16 |
| [Cover](assets/cover-1600x300.png) | PNG, 1600 × 300 |
| [Banner](assets/banner-1200x627.png) | PNG, 1200 × 627 |
| [Gameplay preview](assets/gameplay-landscape-1280x720.mp4) | H.264 MP4, 1280 × 720, 30 fps, 28 seconds, silent, 399,090 bytes |

## Submission requirements and unresolved operations

| Item | Evidence and remaining action |
| --- | --- |
| General compliance and App Review | The [29 November readiness record](evidence/facebook-web-submission-readiness-2026-11-29.md) reports compliant with no required actions; privacy-policy and business-verification checks pass. Requirements still report `can_submit: false` because a previous review is ongoing, while status is `UNSUBMITTED` and `is_pending: false`. Reconcile the actual dashboard state before submission. These responses establish neither approval nor a pending review. |
| Product reviews | The [29 November dashboard check](evidence/facebook-web-submission-readiness-2026-11-29.md) confirms Business Verified and In App Ads Approved; Approved Partner Program, Policy, Quality, IAP, Bot and App Property remain Not Submitted. Create submission and Submit Review are disabled. Disabled commerce and bot features retain conditional gates. |
| Partner application | The [29 November expanded form](evidence/facebook-web-submission-readiness-2026-11-29.md) has blank email, description, off-platform links and Apple Team ID; inherited address/website remain old. The owner has now confirmed the Dobwalls address and roobsworld.com. Business Settings requires phone verification before the correction can be completed; no saved correction is claimed. No Apple ID or mobile-store listing may be invented. |
| Age rating | The [29 November audience check](evidence/facebook-web-submission-readiness-2026-11-29.md) confirms App Details Compliance Complete/not aimed under 13, but Age Rating Verification Incomplete and No IARC Certificate Found. UK and an IARC email are saved. The owner chose 13+ and to retain historical themes. Earlier review found historical war references; review available content and follow-ups accurately. UI translation coverage is not a content-rating review. |
| Public disclosures | [Privacy and Terms were read on 27 November](evidence/facebook-published-disclosures-2026-11-27.md) at their dedicated Riddle Quest URLs. Confirm saved URLs and contact verification. Rendered notices do not establish actual retention, support or deletion performance. |
| Support and moderation | Confirm the operator of grindheadgames@gmail.com for support, privacy and safety. The approved period is 90 days after closure for routine resolved support/report records, with documented dispute/legal exceptions. Operator assignment and an auditable closure/retention process remain unresolved in the [moderation runbook](facebook-moderation-runbook.md); automatic purging is not claimed. |
| Deletion and preserved backend | Preserve the signed deletion callback; an empty generic connector field does not establish its absence. Verify deployed authority and signed deletion behavior within authorized scope. Existing evidence does not certify every identity, reward, context, deletion or entitlement path. Firebase, configuration and provider server modules remain unchanged. |
| Commerce, if included later | Payout, IAP approval, callback acceptance, signed grants, refunds/recovery and consistent deployed configuration remain required. Tax/bank information and certification are owner steps. The owner has confirmed the public business address; this does not complete payout setup or certify financial information. |
| Permissions and optional integrations | BASIC role-account access does not establish public Zero Permissions approval. Messenger bot, community/Rooms, cross-play and stored notification content retain their prerequisites. Claim only supported, enabled behavior actually evidenced. |
| Final action | Review the exact candidate, saved listing, rating and reviewer instructions together. Production promotion, review submission and publication require their separate authorization; none is recorded by this packet. |

## Completion record

Version 28 reconciliation is complete. The packet remains open for the final candidate, dashboard prerequisites, applicable WEB acceptance and operational details. Historical passing checks retain their original candidate and host scope. Documentation preparation itself ran no tests or browser test harnesses; candidate verification is recorded separately.
