# Riddle Quest — Facebook web submission packet

Prepared 29 November 2026 for **Facebook Instant Games on the web (`WEB`)**, app **1748953042991569**. This packet does **not** certify readiness or record review submission, Production promotion or publication.

Use this packet for the current submission task. The [API inventory and detailed journeys](facebook-api-submission-checklist-2026-11-27.md) remain technical references; the [earlier reviewer record](facebook-review-draft-2026-11-27.md) and [October launch checklist](facebook-launch-todo.md) retain their dated evidence. Historical Android diagnostics do not add a phone requirement to this WEB submission.

## Candidate

**Current candidate: Testing version 29.** See its [immutable acceptance receipt](evidence/facebook-testing-version-29-2026-11-29.json) and [bounded desktop host verification](evidence/facebook-web-host-version-29-2026-11-29.md). These records do not certify full submission readiness.

| Identity | Value |
| --- | --- |
| Version / bundle | 29 / `30115973488010814` |
| Source commit | `afa778b3e706e868b0685b4614f5b5f9e573d23e` |
| Archive SHA-256 | `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2` |
| Testing assignment | Exact version and bundle confirmed at 01:23:42.948 UTC on 29 November; Production remains 9 |
| Runtime verification | All 421 files matched at 01:23:13.777811 UTC; no separate dashboard processing field was read |

Version 29 was uploaded once and accepted through the canonical exact-hash command after runtime comparison and dashboard Testing readback. The dashboard shows Quality Review Unknown, which is not approval. Earlier [version 28 observations](evidence/facebook-testing-version-28-2026-11-29.json) retain their original scope and do not certify this candidate.

The [actual WEB session](evidence/facebook-web-host-version-29-2026-11-29.json) verified physical keyboard entry/deletion, real Activity profile frames sized 48 × 48 px and 244 × 64 px inside a 300 × 64 px row, overlay removal, enabled community actions, native friend-chooser cancellation and normal Quit. One startup reload was needed. No recipient was selected, no community action was invoked, and genuine hidden/resume and new-progress persistence remain unproven in that session.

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

For internal acceptance, record host, candidate identity, account eligibility, expected result and observed result. Keep unavailable, cancelled, failed and completed outcomes distinct. Remaining checks include first-load reliability, new-progress persistence, genuine hidden/resume, remaining overlay variants, enabled social delivery/co-play, applicable ad failures and entitlement suppression, deletion and account isolation. Use a disposable authorized account for destructive account checks. This document does not independently authorize test execution, messages, purchases, refunds or deletion.

## Saved listing

The dashboard read at **01:26:50.949 UTC on 29 November** confirmed suitable existing copy, publisher and category. Preserve that saved copy; no style-only rewrite was applied. The [readiness record](evidence/facebook-web-submission-readiness-2026-11-29.md) retains the private receipt hash.

**Title:** Riddle Quest

**Tagline:** Crack the clues. Find the word.

**Short description:** Solve riddles with colour clues, build your streak and take on daily word puzzles in Riddle Quest.

**Description:** Put your word skills to the test in Riddle Quest. Read the riddle, guess the hidden answer and use colour clues to work out which letters belong and where they fit. Explore Classic puzzles and Daily Challenges, earn in-game coins and use hints when you need a little help. Track your progress and celebrate achievements as you solve. Optional in-app purchases are planned but are not available in the current testing build.

**Publisher:** Roobs World Limited. **Category:** Trivia & Word. The public website is https://roobsworld.com and support is grindheadgames@gmail.com; the separate Business Settings correction remains pending.

## Approved Partner Program draft

At **01:37:01.356 UTC**, the email, business description and off-platform links were entered into the live Partner application draft. No Save Draft control was present, no application was submitted and persistence has not been proven. Apple Team ID remained empty without a visible error; Submit application exposed no disabled ARIA state, so the empty field is not an established hard blocker. Server-side validation remains unknown.

The owner confirmed the Dobwalls business address and roobsworld.com and authorized replacing the old phone with the current number. The block is Meta account authentication, not missing permission or a missing replacement number. Business Settings and the normal account contact-add flow still require an existing-number authentication route; no phone/contact or business-field correction has been saved. Continue through an already trusted device or Meta's normal account-recovery process when available.

**Business and game description:** Roobs World Limited is a UK software and games company trading as Roobs World. We develop Riddle Quest, an HTML5 riddle and word game for Facebook Instant Games on the web. Players solve written clues using letter-by-letter answer entry and colour feedback, play Classic puzzles and Daily Challenges, earn game coins through play, use hints and collect achievements. The intended Facebook audience is eligible players aged 13 and above, subject to higher platform or local age requirements. The Facebook client uses Meta's game APIs for platform features and keeps saved game progress through our existing services. Supported hosts offer optional friend and sharing actions. Eligible players can choose a rewarded video for another attempt; this does not award coins. Interstitial and banner availability depends on provider support and account eligibility. Purchases are disabled in the current candidate, and tournaments are excluded. We publish game-specific privacy information and Terms and provide support through our published email address. We are preparing the required partner, policy and quality review steps before making the game publicly available. Our submitted claims will reflect the final tested web candidate and its enabled features.

**Off-Facebook portfolio link:** [Riddle-Q on Jest](https://jest.com/g/riddle-q) was verified as a listing on 19 September. The current check loads the Jest messaging shell with Open on phone; it does not establish current game-listing or gameplay acceptance. The link was entered into the unsubmitted draft as portfolio context, not as a Jest SDK integration in the Facebook client or artifact.

**Prepared clarification for Meta:** We are applying for Riddle Quest (app 1748953042991569), a web-only Facebook Instant Game. We do not have an Apple Developer account or Team ID. The legacy application form asks for an Apple Team ID, but its linked FAQ redirects to a generic overview, and the current Approved Partner Program guide does not list an Apple account as a prerequisite. Which value or application flow should a web-only developer use for this field?

## IARC review preview and prepared clarification

The questionnaire was filled from the [audited content and feature notes](evidence/facebook-rating-content-notes-2026-11-29.md) and advanced with **Next** to the **Rating Certificate** review screen at **01:35:39.229 UTC**. The Terms of Use/age-of-majority checkbox remained **false**, **Finished** was not clicked, and no final certificate or certificate ID was verified. The [readiness record](evidence/facebook-web-submission-readiness-2026-11-29.md) preserves the preview's evidence hash.

Two questionnaire interpretations require clarification before certification. A literal positive answer for other games that use and reward in-game currency, based on earned coins and paid retries, produced preview **ACB Restricted / Simulated Gambling** and **IGRS 18+ / Gambling**. Separately, the choices for text-only historical violence produced the summary **“Reactions to violence are depicted realistically”**, although the game has no such depiction. These are preview outputs, not an issued or published classification. Do not change answers merely to obtain a lower rating.

**Prepared clarification for IARC/Meta — not sent:** Riddle Quest is a text-based riddle game. Ordinary puzzle wins award game coins, and coins can buy hints or another attempt; they cannot be redeemed for cash. The reviewed game has no playable casino or bingo mode. A written Italian trivia clue describes Tombola, while other clues refer to dice and board games. Does the question about other games using and rewarding in-game currency include this puzzle economy, and how should the separate Tombola reference be declared without implying a playable gambling simulation? Historical trivia also refers to human warfare and injuries entirely in text, with no attack images, animations, victim reactions or gore. Which follow-up choices represent references-only material when the form's realism questions produce a summary saying reactions are depicted realistically? We want the recorded answers and final certificate to describe the actual game accurately.

## Existing submission media

The [media preparation record](assets/README.md) records Meta acceptance of all required images and the preview. Local dimensions and video metadata were rechecked on 29 November; no new media was created. A fresh dashboard inspection also confirmed the 1600 × 300 cover and 1200 × 627 banner. Additional banner sizes showed Upload Image, without an observed requirement to populate them. The preview is genuine earlier hosted gameplay, not current-candidate acceptance evidence.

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
| Partner application | The [01:37 draft observation](evidence/facebook-web-submission-readiness-2026-11-29.md) records email, description and off-platform links entered; persistence and submission are unproven. Apple Team ID is empty with no visible error or disabled ARIA state on Submit application; no hard Apple blocker is established. Inherited business details remain old, with their authorized correction blocked on existing-number authentication. Continue through a trusted device or Meta account recovery; no Apple ID or mobile-store listing may be invented. |
| Age rating | Earlier audience readback showed Age Rating Verification Incomplete and No IARC Certificate Found. The [1,731-record audit](evidence/facebook-rating-content-notes-2026-11-29.md) informed the questionnaire, which reached its Rating Certificate review preview at 01:35:39.229 UTC. Terms/majority acceptance remains unchecked and Finished untouched; no final certificate/ID is verified. Clarify the earned-coin/gameplay and text-only violence interpretations above before certification. |
| Public disclosures | [Privacy and Terms were read on 27 November](evidence/facebook-published-disclosures-2026-11-27.md) at their dedicated Riddle Quest URLs. Confirm saved URLs and contact verification. Rendered notices do not establish actual retention, support or deletion performance. |
| Support and moderation | Confirm the operator of grindheadgames@gmail.com for support, privacy and safety. The approved period is 90 days after closure for routine resolved support/report records, with documented dispute/legal exceptions. Operator assignment and an auditable closure/retention process remain unresolved in the [moderation runbook](facebook-moderation-runbook.md); automatic purging is not claimed. |
| Deletion and preserved backend | Preserve the signed deletion callback; an empty generic connector field does not establish its absence. Verify deployed authority and signed deletion behavior within authorized scope. Existing evidence does not certify every identity, reward, context, deletion or entitlement path. Firebase, configuration and provider server modules remain unchanged. |
| Commerce, if included later | Payout, IAP approval, callback acceptance, signed grants, refunds/recovery and consistent deployed configuration remain required. Tax/bank information and certification are owner steps. The owner has confirmed the public business address; this does not complete payout setup or certify financial information. |
| Permissions and optional integrations | BASIC role-account access does not establish public Zero Permissions approval. Messenger bot, community/Rooms, cross-play and stored notification content retain their prerequisites. Claim only supported, enabled behavior actually evidenced. |
| Final action | Review the exact candidate, saved listing, rating and reviewer instructions together. Production promotion, review submission and publication require their separate authorization; none is recorded by this packet. |

## Completion record

Version 29 artifact acceptance is complete. The packet remains open for dashboard prerequisites, applicable WEB acceptance and operational details. Historical passing checks retain their original candidate and host scope. Documentation preparation itself ran no tests or browser test harnesses; candidate verification is recorded separately.
