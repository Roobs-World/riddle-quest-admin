# Facebook WEB rating content notes — 29 November 2026

These notes prepare accurate answers for the rating questionnaire. They are not an issued rating, a submitted questionnaire, or proof of the complete live content corpus. The owner has selected a 13+ audience and retained historical themes; that audience choice does not determine the ratings authority's result.

## Scope and content provenance

Read-only inspection covered all English clue/answer records in the local canonical race files: 180 in `firebase-functions/content/race-en-reviewed-v1.json` and 177 in `firebase-functions/content/race-en-reviewed-v2.json`. The v1 file has SHA-256 `fc6d4f936b8f7f697bdc5e5c43483478eb0d40ced52cdc45bfcff25ece859844`; v2 has SHA-256 `615abbb81c87d2544e1b7b8cca5219195130e3e7ec58d4fb22edf2181c91821c`. Reading these files does not establish which records or translations are currently published to Facebook players.

Facebook is a networked game. Classic and Daily obtain localized records through the existing server content repository (`firebase-functions/src/gameplay/content/riddleRepository.ts`), including an English fallback when a localized Classic record is unavailable or unsuitable. No live database records were requested in this inspection. The complete current Classic/Daily catalog, live race inventory and published translations remain unverified.

`src/content/generated/youtube-content-v1.json` contains 180 records for each of 16 locales for separate self-contained targets. It is not a substitute for the Facebook corpus. Facebook's artifact audit explicitly excludes that content runtime. The retained [Testing 28 archive](facebook-testing-version-28-2026-11-29.json) contains no `youtube-content` file. No all-locale Facebook content certification follows from reviewing the standalone bundle.

## Concrete content references

The examples below are brief written trivia references. The inspected records do not depict the referenced events visually or contain instructions for committing violence.

| Topic | Canonical examples | Questionnaire preparation |
| --- | --- | --- |
| Historical warfare and raiding | Both versions: `race:history:05` describes Norse raiding; `race:history:08` refers to Sparta's warrior society; `race:history:24` asks about the wars between Rome and Carthage. v1 additionally has `race:history:13` about the Crimean War and `race:history:16` about Verdun in the First World War. | Disclose written historical war/violence references where the actual question includes references. Do not describe them as playable combat, injury animation or graphic violence. |
| Disaster, death and disease | v1 `race:history:11` concerns Pompeii buried by Vesuvius. v2 `race:history:v2:11` concerns Titanic sinking and `race:history:v2:16` describes a deadly disease in medieval Europe. | Review fear/death-related follow-ups against their precise wording. The examples are factual text, with no graphic injury detail. |
| Film and fictional conflict | Both versions name Rocky, Jaws, Bond, Star Wars, The Shining, The Ladykillers and the Dollars Trilogy in `race:film:03`, `:04`, `:06`, `:08`, `:09`, `:21` and `:28`. v1 `race:film:14` describes crime films; `race:film:17` refers to a dangerous stunt. | Mention references to these works if requested. Naming a work does not mean its footage, violence or age rating is reproduced in the game. |
| Blood and anatomy | v2 `race:science:v2:15` asks which organ pumps blood; `race:science:v2:17` asks about the skull protecting the brain. | These are educational anatomy references, not bloodshed or gore. |
| Reproduction | v1 `race:science:17` refers to male reproductive cells in seed plants. | This is botanical content, not sexual activity or sexual imagery. |
| Language, sexual content, substances and gambling | Full reading of these two English files found no profanity, sexual activity, nudity, illegal-drug use, tobacco/alcohol use, or gambling depiction. A bottle riddle, a coin riddle and the word “between” are not evidence of alcohol or betting. | This finding applies only to the inspected English records. It cannot justify blanket negative answers for uninspected live Classic/Daily content, translations, player names or advertisements. |

## Interactive features and monetization

Use the features that are actually included in the submitted candidate, and preserve conditional status where a feature is disabled.

| Feature | Verified source or existing evidence | Rating/disclosure consequence |
| --- | --- | --- |
| Digital purchases | `platforms/web/facebook/src/commerce/facebookCatalog.ts` defines six fixed coin packs and one durable Remove Interstitial Ads product. The entry composes commerce only for an eligible 13+ account, enabled server configuration and available Meta payments. [Payment readiness](../facebook-payments.md) records commerce as disabled; no successful checkout is established. | If purchases are included in the submitted release, declare digital purchases. Do not claim purchase readiness merely because the catalog exists. If submitting with commerce disabled, describe that scope explicitly and review the questionnaire again before enabling it. |
| Randomized purchases | The catalog grants fixed amounts of coins or a fixed ad-removal entitlement. [Facebook disclosures](../facebook-privacy-draft.md) explicitly describe these as non-randomized products. | Do not label fixed packs as loot boxes. This is not an audit of every future economy feature. |
| Advertisements | Facebook composes provider-gated interstitial, rewarded-video and banner capabilities. [Recorded desktop acceptance](facebook-desktop-ads-save-version-24-2026-11-28.md) includes an interstitial and a rewarded continuation. The rewarded offer grants one extra attempt, not coins or cash. | Disclose advertising and rewarded advertising where asked. Advertisement creative was not reviewed by this content inspection and is not covered by the local clue finding. |
| Player interaction | Play with friends, matchmaking, standings, rival interactions, invitations and native sharing remain in the web scope. Optional presence exposes coarse state to eligible rivals. | Do not answer that the game has no interaction with other users simply because it lacks chat. Follow the questionnaire's definitions for online interaction and sharing. |
| Player text and images | `FacebookPlatformBootstrap.ts` permits game-username editing and disables arbitrary avatar upload. Facebook profile overlays may display provider-owned identity. The [privacy draft](../facebook-privacy-draft.md) and [moderation runbook](../facebook-moderation-runbook.md) state that this version has no voice/text chat; reports use fixed categories without narrative text. | Account names remain user-controlled content even without chat. Describe the actual identity, report and block surfaces rather than claiming that all displayed material is authored by the game. |
| Cash prizes or wagering | The existing release description says coins are used within the game and cannot be redeemed for cash; the reviewed purchase catalog is fixed. No gambling game appears in the inspected local English clues. | Do not equate earning/spending game coins or a timed skill race with cash gambling. Confirm the complete release economy and the actual question before making a whole-product declaration. |

## Certificate and remaining evidence

The [27 September dashboard record](facebook-review-readiness-2026-09-27.md) says **No IARC Certificate Found**, with 13+ audience compliance marked complete. The [historical review draft](../facebook-review-draft-2026-09-19.md) records a saved contact email/country, unfinished follow-ups, and draft declarations of violence references and digital purchases. Neither record proves a certificate was subsequently issued.

Those repository records treat completing the rating as a review-readiness task. They do not prove that a missing certificate is a universal hard block on every current Facebook WEB review route, nor identify it as the cause of today's disabled review controls. Read the current dashboard's field-specific requirements before describing it as mandatory or optional. Do not invent a certificate, choose an expected regional rating manually, or declare every content category absent to finish the form.

Before completing the questionnaire, reconcile the exact release scope and current certificate status; obtain a bounded, authorized inventory of the live Classic/Daily and race content in all served languages; review the remaining content against the questionnaire; and retain the actual answers and resulting certificate/reference. This inspection made no Firebase/configuration changes, database requests, questionnaire submission, tests, or browser actions.
