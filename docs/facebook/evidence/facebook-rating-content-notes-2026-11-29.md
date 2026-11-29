# Facebook WEB rating content notes — 29 November 2026

These notes support the completed rating questionnaire and [issued IARC certificate](facebook-iarc-certificate-2026-11-29.json), verified attached in Meta on 29 November. An initial local-source review was followed by an authorized, bounded read of live content. The owner selected a 13+ audience and retained historical themes; that choice did not determine the regional rating results. Certificate issuance is separate from submitting the game for review or publication.

## Scope and content provenance

Read-only inspection covered all English clue/answer records in the local canonical race files: 180 in `firebase-functions/content/race-en-reviewed-v1.json` and 177 in `firebase-functions/content/race-en-reviewed-v2.json`. The v1 file has SHA-256 `fc6d4f936b8f7f697bdc5e5c43483478eb0d40ced52cdc45bfcff25ece859844`; v2 has SHA-256 `615abbb81c87d2544e1b7b8cca5219195130e3e7ec58d4fb22edf2181c91821c`. Reading these files does not establish which records or translations are currently published to Facebook players.

Facebook is a networked game. Classic and Daily obtain localized records through the existing server content repository (`firebase-functions/src/gameplay/content/riddleRepository.ts`), including an English fallback when a localized Classic record is unavailable or unsuitable. The initial local inspection did not read the live database. The separately authorized content-only read below establishes a bounded inventory at its observation time; future generated content is outside that snapshot.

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
| Language, sexual content, substances and gambling | Full reading of these two English files found no profanity, sexual activity, nudity, illegal-drug use, tobacco/alcohol use, or gambling depiction. A bottle riddle, a coin riddle and the word “between” are not evidence of alcohol or betting. | This finding applies only to the local English race files. The later live inventory below adds actual alcohol and bingo-style game references; do not carry the race-only finding into the whole-game answers. |

## Authorized live content inventory

At **01:23:45 UTC on 29 November 2026**, existing administrative credentials were used for read-only Firestore REST requests to the fixed sixteen `localizedRiddles/{locale}/riddles` content collections in `riddle-quest-ec2b2`. The field mask included only clue text, answer, canonical content ID, locale, category, difficulty/quality, Classic/Daily index/date and race eligibility. No user, account, identity, purchase, moderation, or other personal records were read. No database write, configuration change, Function invocation, backend build or deployment occurred.

The read returned **1,731 records**: **621 with Classic indexes, 930 dated/current Daily records, and 180 race-eligible records**. All had text and answer fields. Counts matched the immediately preceding aggregate queries. This was a bounded paginated read, not a transaction snapshot; it does not prove every stored historic Daily item is currently offered to a player. Japanese and Korean dated content extended through 29 November; the other sampled dated sets ended on 28 November. Classic supply varies by locale.

| Locale | Total | Classic | Daily | Race eligible |
| --- | ---: | ---: | ---: | ---: |
| en | 291 | 53 | 58 | 180 |
| es | 113 | 55 | 58 | 0 |
| pt | 88 | 30 | 58 | 0 |
| fr | 113 | 55 | 58 | 0 |
| de | 88 | 30 | 58 | 0 |
| ja | 99 | 40 | 59 | 0 |
| ko | 89 | 30 | 59 | 0 |
| hi | 123 | 65 | 58 | 0 |
| ru | 88 | 30 | 58 | 0 |
| tr | 88 | 30 | 58 | 0 |
| ar | 111 | 53 | 58 | 0 |
| id | 88 | 30 | 58 | 0 |
| it | 88 | 30 | 58 | 0 |
| nl | 88 | 30 | 58 | 0 |
| pl | 88 | 30 | 58 | 0 |
| vi | 88 | 30 | 58 | 0 |

All 180 live English race clue/answer/canonical-ID tuples exactly match `firebase-functions/content/archive/race-en-reviewed-v2-before-length-exclusions.json`, SHA-256 `e4ed372c49ed6a6d7f98f583549f86f192b6b5eec9890fe92b721b59cdfe4ef1`. They contain the 177 current v2 records plus three ordinary geography/fortification clues: Brazil, Germany and castle. They do not match the original v1 corpus as a whole. No live race-eligible records were returned in the other fifteen locale collections; this does not establish the server's complete locale fallback/routing behavior.

Private content snapshots remain under `/tmp`; this document retains counts, hashes and brief relevant examples instead of republishing the answer-bearing corpus:

| Evidence | SHA-256 |
| --- | --- |
| `rq-facebook-rating-content-snapshot-2026-11-29.json` | `3da20a71627d61eaf3d081148d8595b8b619443a17b1583cb13eb4b3b69c33a8` |
| `rq-facebook-rating-content-summary-2026-11-29.json` | `db214437a128a6f3b587fb4813b61d28820185760ab32f2271984e2aa721cfbd` |
| `rq-facebook-rating-content-screen-2026-11-29.json` | `abbf7ce91b915a5b4af6b260a289aee469af7f315ab22b8e4839de09684393f8` |

A broad multilingual lexical screen was followed by semantic reading of all **1,731 clue/answer records**, split between two agents: 957 English/Spanish/Portuguese/French/German/Italian/Dutch/Polish records and 774 Arabic/Hindi/Japanese/Korean/Russian/Turkish/Indonesian/Vietnamese records. This is an agent review, not a native-speaker or ratings-authority certification. Keyword hits include false positives: German *Waffel* means waffle, Korean dough/porridge words contain a character sequence that can mean death elsewhere, and Turkish *seksek* means hopscotch. Full reading also located the Tombola, archery, injury and poisoned-gift references below that the initial patterns missed.

### Findings added by the live corpus

- **Alcohol references are present in twelve locales:** en, es, pt, fr, de, ja, ko, ru, it, nl, pl and vi. Examples include English `daily-2026-10-20` linking yeast to alcohol, Spanish `classic_55` serving wine from a bottle, Portuguese `daily-2026-11-11` with wine as its answer, French `daily-2026-11-07` about fermentation, German `daily-2026-10-24` about brewing, Japanese `daily-2026-11-05` about sake, and Korean `daily-2026-11-12` about barley used for beer. These are short factual/cultural references, not depicted intoxication or interactive drinking. The four other locales had no alcohol positive in the lexical screen; that negative screening result is not a guarantee about future records.
- **Medical-drug references are present.** English `classic_44` asks about a syringe that pushes medicine through a hollow needle. Vietnamese `daily-2026-11-05` asks about cotton woven into clothing or rolled into balls to absorb antiseptic medicine (*thuốc sát trùng*). The observed IARC follow-up offers **Medical Drugs**, so these should be declared as references rather than omitted because they are not illicit substances. No misuse, recreational consumption or intoxicating effect is described. Japanese *薬味* in `daily-2026-10-30` means a food condiment; Korean toothpaste and unrelated words containing similar syllables are not additional drug findings.
- **Violence and injury references are present.** In addition to the English historical race clues, Hindi `daily-2026-10-19` describes a bow as a weapon; Arabic `classic_23` describes an arrow shot from a bow and `daily-2026-11-10` an archer's bowstring; Korean `daily-2026-11-16` describes a slingshot launching a stone. Spanish `daily-2026-11-22` and Polish `daily-2026-10-30` refer to Snow White's poisoned apple. Italian `daily-2026-10-26` mentions a cast for a broken arm; German `daily-2026-10-21` refers to a boxing ring. Hindi `daily-2026-11-18` mentions a minor barber cut; Russian `daily-2026-10-25` a forehead bump and `daily-2026-11-26` a broken arm; Indonesian `daily-2026-10-30`, `daily-2026-11-03` and `daily-2026-11-20` concern wound stitches/cotton and a broken arm. These are written references without an attack animation, victim reaction or gore.
- **A bingo-style game is referenced.** Italian `classic_26`, answer `tombola`, describes drawing numbers from 1–90 and marking combinations on cards. Because the current questionnaire explicitly includes bingo and gambling themes, do not simply answer no without handling this reference. The riddle does not itself run a bingo simulation, take a stake or award a gambling payout. Ordinary dice/chess/domino trivia and Polish billiards chalk are also present.
- **Fantasy and supernatural text is present.** English `daily-2026-11-16` names a vampire; the Snow White references above concern a fairy tale. These texts alone do not satisfy the actual Fear question, which asks about pictures or sounds. German anatomy/horsefly and other locales' heart/blood clues describe biology without gore.
- Full reading across all sixteen locales found no explicit sexual content, nudity, sexual violence, profanity, crude bodily-function humor, Nazi/terror advocacy, or crime instructions in the snapshot. Dutch greeting-kiss wordplay is nonsexual; French/German acorn terms and Polish culinary poppy are not sexual or drug content in their actual contexts. Indonesian `daily-2026-10-31` mentions a firecracker's fuse delay, without a manufacturing recipe or criminal scenario. Ordinary cards, dice, chess, sumo and other sport/game references remain distinct from playable gambling; the Italian Tombola reference still needs the questionnaire treatment above.

### Pictures and sound

The actual logo, mascot and open/closed treasure-chest WEBP files were visually inspected: friendly cartoon branding and coins, without frightening imagery. The home/wheel/starfield SVGs contain abstract decoration and stars. The remaining external game textures are named planet, moon, ring and sun textures; no scary scene was established from that inventory alone.

`GameFrameApp.tsx` loads one looping `assets/audio-web/music.webm` track. Its source hash is `f8f748665f85b926ef15a8bc7769f057720955f9e0db07c79fc11ed1dcaedab7`; media inspection reports mono Opus, **197.013 seconds**. `useGameAudio.ts` contains no separate win/loss/scare sound assets: feedback unlocks the same track. This is source/media metadata inspection, not an audible review of the whole track. Do not claim a completed all-media Fear clearance solely from filenames or those metadata.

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

### Earned coins and the broad gambling follow-up

The observed questionnaire separately offers **Themes**, playable bingo, playable casino/lottery/racetrack games, and a broad option for other games using in-game currency/tokens to play while rewarding the same currency through gameplay. Two distinct facts need to remain visible:

1. Italian `classic_26` is a written **Tombola reference**. It is not playable bingo. No playable casino, lottery or racetrack implementation was identified in this inspection.
2. Ordinary riddle play starts without a coin entry charge, but a player can spend earned coins on an extra attempt and then win more coins. An initial literal reading treated that as a positive **other games** answer; that interpretation is superseded by the official-definition review below. A purchased attempt in a skill puzzle does not by itself establish simulated gambling.

The current source prices in [`src/progression/economy/rewardRules.ts`](../../../src/progression/economy/rewardRules.ts) are **25 coins per hint, 50 per continuation, and 100 per skip**. Its base win rewards are Classic **25/40/60** and Daily **75/100/125**, by difficulty, before separate bonuses. References in older records to a 100-coin continuation are historical and do not describe these current source constants.

[`src/commerce/browser/commerceCosts.ts`](../../../src/commerce/browser/commerceCosts.ts) imports those shared prices. [`src/commerce/components/ContinueActions.tsx`](../../../src/commerce/components/ContinueActions.tsx) offers the coin-funded additional attempt when an economy authority exists; its availability is separate from `commerceAvailable`, which controls the real-money Shop link. In the preserved backend source, [`firebase-functions/src/shared/constants.ts`](../../../firebase-functions/src/shared/constants.ts) imports the same continuation price, and [`firebase-functions/src/gameplay/sessions/singlePlayerSession.ts`](../../../firebase-functions/src/gameplay/sessions/singlePlayerSession.ts) deducts the coin-funded charge and records one granted continuation. Ad-funded continuation uses zero coins. This source inspection is not a fresh verification of the deployed backend's exact prices.

There is no wager pot, stake selected by a player, cash-out or transferable reward established here. The Australian Classification Board's [official gambling-content FAQ, page 2](https://www.classification.gov.au/sites/default/files/documents/game-guidelines-for-gambling-like-content-faq.pdf) describes simulated gambling through an interactive gambling-like service, a stake, a randomized outcome and the possibility of losing the stake. The reviewed skill-puzzle continuation does not meet those combined criteria. This is an application of the official definition to the documented mechanic, not an attempt to select a lower desired rating.

At **01:47:23.891 UTC**, the draft answer for other games using/rewarding currency was corrected to **false**. **Gambling themes: true / not prominent** was retained for the Italian Tombola reference; playable bingo and playable casino/lottery/racetrack remained **false**. Corrected-response receipt SHA-256: `70c8279dd05958c301e97a8ef3fd4474c13b67e0abe72d83f1615286b41cad7d`.

### Realistic descriptions and the corrected preview

The actual IARC form's **Reactions → Realistic** help (`/Demo/Help/454`) was read at **01:46:55.483 UTC**. Its definition explicitly includes **“descriptions of violence in a real-world setting.”** Historical written warfare therefore supports **Realistic** together with **Referred to**; no missing N/A interpretation remains. The generated summary's wording about realistically depicted reactions does not add a visual depiction to the game. Private help receipt SHA-256: `c60acdb9032463a721805e07977e9794f78d599bea210bd4ab65600f7b9a8ad6`.

The corrected review preview at **01:47:35.844 UTC** showed Australia **Parental guidance** with **Mild Gambling Themes, Online Interactivity and Chat**, ESRB **Everyone 10+** with **Violent References, Alcohol Reference**, PEGI **3**, and Indonesia **18+ / Gambling**. These are selected examples of that provisional preview, summarized in the [readiness record](facebook-web-submission-readiness-2026-11-29.md). Its private receipt SHA-256 is `a00f0301244ffd6438494ab3b51f00a6e1d97e4c42ba5b2d9feeba6b7c71a610`; at that moment Terms was unchecked, Finished had not been clicked and no certificate links were present. The later authorized issuance below supersedes that pending-certification state.

## Certificate and remaining evidence

After explicit owner confirmation of age of majority, Terms acceptance and certificate authorization, Terms was checked and **Finished** selected. Meta displayed certificate **`11f7bd19-cdac-8b0b-8e10-3fcdc4fca437`** and **Age Rating Verification: Complete** at **01:49:31.554 UTC**; fresh navigation reconfirmed both at **01:49:44.862 UTC**. See the [sanitized issuance/readback record](facebook-iarc-certificate-2026-11-29.json). Meta's table verified ESRB, DGSC, ACB, Generic, USK, ClassInd and PEGI results, with Users Interact on each. Saudi/Korean/Indonesian/Russian values appeared only in the previous review preview and were not rendered in that final Meta table.

The [27 September dashboard record](facebook-review-readiness-2026-09-27.md) says **No IARC Certificate Found**, with 13+ audience compliance marked complete. The [historical review draft](../facebook-review-draft-2026-09-19.md) records a saved contact email/country, unfinished follow-ups, and draft declarations of violence references and digital purchases. Neither record proves a certificate was subsequently issued.

Those repository records treat completing the rating as a review-readiness task. They do not prove that a missing certificate is a universal hard block on every current Facebook WEB review route, nor identify it as the cause of today's disabled review controls. Read the current dashboard's field-specific requirements before describing it as mandatory or optional. Do not invent a certificate, choose an expected regional rating manually, or declare every content category absent to finish the form.

The live content inventory and two-agent semantic reading are complete within the fixed snapshot above, and the final certificate reference is retained. Classic supply and Daily generation can add content after this observation; existing all-ages generation/review prompts in `firebase-functions/src/riddles/openaiService.ts` do not assure that every future output fits the issued rating. The content and media inspection limits remain as recorded above. The inventory made read-only requests without Firebase/configuration changes or database writes. The later questionnaire edits and authorized certification are recorded separately; no game review submission or publication occurred.

## Mapping to the observed IARC questions

The saved questionnaire text, its in-form help and the official-definition review support this mapping. It describes the corrected responses used before owner-authorized certification; no submitted game review or publication is claimed.

| Question | Supported treatment for this release scope |
| --- | --- |
| Violence, Blood, or Gory Images | **Yes; Referred to; Realistic.** The question includes references, and the form's Realistic help expressly includes descriptions of violence in a real-world setting. These choices describe historical human-context text without gore, depicted victim reactions or playable attacks. The whole game is a trivia/word game, not a war setting. |
| Fear | Textual vampire/fairy-tale references do not establish **pictures or sounds** likely to frighten. Inspected branding/chest/background art supplies no positive; whole-track audible review remains unestablished here. |
| Sexuality, Suggestiveness, or Dating Games | No positive in the full clue review; friendly kissing, marriages, human/plant anatomy and breeding descriptions are not presented sexually. There is no dating gameplay in the reviewed scope. |
| Gambling Themes, Simulated Gambling, or Real Gambling | Corrected draft: **Themes: Yes / not prominent; other games using/rewarding currency: No; playable bingo/casino/lottery/racetrack: No.** Tombola is written trivia. The ordinary skill-puzzle retry does not meet the combined official simulated-gambling criteria above. No real-money betting or cash payout is established here. |
| Language | No offensive-language positive in the reviewed game-authored clues. The questionnaire excludes user-generated content; game usernames do not alter that scoped finding. |
| Controlled Substance | **Yes: alcohol and Medical Drugs references.** Medicine administered by syringe and antiseptic medicine are explicit; no illicit-drug/tobacco positive was found. Culinary poppy is not evidence of recreational drug use. No substance consumption, misuse or intoxication is depicted. |
| Crude Humor | No humorous belching, flatulence or vomiting in the reviewed clues. |
| Digital Purchases, Cash Convertible Rewards, or NFTs | Answer for the submitted configuration. Commerce is currently gated off; a retained catalog is not proof of available checkout. A purchase-enabled submission requires a positive digital-purchases declaration. Coins are not cash-convertible rewards, and no NFTs are in the reviewed scope. |
| Native user interaction/content exchange | Native sharing/invitation and game interactions are present even though free chat and arbitrary avatar uploads are absent. **Yes** is the supported conservative description where the form includes native text/image sharing. |
| Social safety follow-ups | **Blocking: Yes; reporting: Yes; chat moderation: No, because there is no chat; restriction to friends only: No, because public matchmaking remains available.** Existing report/block surfaces do not establish an operational moderation team or completed retention process; the [moderation runbook](../facebook-moderation-runbook.md) retains those separate limits. |
| Precise physical location shared with users | No such feature was identified in the reviewed Facebook capabilities; coarse online/playing presence is not precise physical location. |
| Nazi symbols/propaganda, Korean anti-national historical distortion, terrorism advocacy, realistic crime techniques | No positive in the complete clue snapshot. This is a content observation rather than a legal certification. No instruction to commit a crime appears; everyday tools, archery and basic firecracker-fuse references are not crime tutorials. |
