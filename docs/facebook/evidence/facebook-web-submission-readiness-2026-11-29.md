# Facebook WEB submission readiness — 29 November 2026

App **1748953042991569**, Riddle Quest. This is an interim preparation record for the Facebook **WEB** submission. It records current dashboard blockers and local candidate verification, not complete submission readiness. No Production promotion, review submission or publication is recorded.

## Current review state

The live Meta connector reported compliant with no required actions. Privacy-policy and business-verification prerequisite checks passed. Its review requirements still reported `can_submit: false`, saying a previous review was ongoing, while review status returned `UNSUBMITTED` and `is_pending: false`. These conflicting responses do not establish an approved or pending review.

The authenticated product-review dashboard at **01:17:12 UTC** showed:

| Review | Observed status |
| --- | --- |
| Business Verification | Verified |
| In App Ads | Approved |
| Approved Partner Program | Not Submitted |
| Policy | Not Submitted |
| Quality | Not Submitted |
| In App Purchases | Not Submitted |
| Bot | Not Submitted |
| App Property | Not Submitted |

Both **Create submission** and **Submit Review** exposed `aria-disabled="true"`. Neither control was used to submit. Product-specific statuses and the general connector contradiction remain distinct; Business Verified and Ads Approved do not satisfy the other review rows.

The private product-review receipt has SHA-256 `caa75ba6c20849930c598f1f2a3b7ec365c31be4151cc74fca7db0a0f2fb224c`. Raw receipts remain outside the repository because dashboard pages may contain account or business details.

## Partner application and business correction

The initial expanded application showed empty email, business-description, off-platform-link and Apple Team ID fields and inherited the old business address and website. The previously documented absence of an Apple Developer Team ID remains; the form's FAQ link again redirected to an overview. This initial observation does not establish whether the Apple field is mandatory for a web-only application.

The owner explicitly confirmed **3 Wherry Way, Dobwalls, Liskeard, PL14 4NS** and **https://roobsworld.com** for the business correction, and later authorized replacing the old phone with the current number. The direct Business Settings verification field is disabled and still names the existing number ending **6052**. The normal Meta account contact-add flow also requires authentication using an existing number, offering SMS/WhatsApp options ending **6052** or **4531**. The owner repeated the current replacement number; no accessible existing-number authentication route has been established. This is an authentication block, not missing authorization or a request to supply the same number again. Resume through an already trusted device or Meta's normal account-recovery process when available. No new phone/contact or business-field correction has been saved. No full phone number, verification code, tax identifier, banking data or certification is retained here.

The private expanded-form receipt has SHA-256 `cce14ed024df897251e74221d13dc908eb22cb23b6b8cfad9197b791d90afc00`. The prepared [WEB packet](../facebook-web-submission.md) contains current game copy and reviewer instructions; draft text in a repository file does not establish persistence in Meta.

The current [Approved Partner Program guide](https://developers.facebook.com/documentation/games/launch/approved-partner-program), read through the browser, requires partner acceptance before going live and lists business/contact information, a description, and links to games on gaming websites or mobile stores. It does not list an Apple Team ID. This documentary omission does not establish the legacy form's actual validation behavior. Cross-Play Management remains **Not Linked**; no association was created.

At **01:37:01.356 UTC**, the email, business-description and off-platform-link fields were filled from the prepared packet in the live Partner application. Apple Team ID remained empty; no visible error appeared and Submit application exposed no disabled ARIA state. Therefore an Apple Team ID is not established as a hard client-side blocker, and server-side submission validation remains untested. Create submission and Submit Review remained disabled.

This is an **unsubmitted, ephemeral draft**: no Save Draft control was present, no submission was clicked and persistence was not verified. The private filled-draft receipt has SHA-256 `8f3a13228b809bd4f0c25b1016999c7b3b2eae7f1f8cc14058fcba072f873a81`. The linked off-Facebook Jest page currently loads a messaging shell with Open on phone, not independently accepted current game-listing or gameplay evidence. No alternate game ID or Apple ID was invented.

## Candidate preparation and Testing version 29

[Version 28](facebook-testing-version-28-2026-11-29.json) was reconciled without retransmission. The receipt binds source `354680fd8ad659c908df64bb35f91b548054457f`, bundle `30314469244823891` and archive SHA-256 `4a4a7b1c45b3ebb2712d9c4c6c97aa622889eb2eeb1af3af19fde965827ba15d`. Its exact Testing assignment was observed at **01:04:42.532 UTC**, and all **421** runtime files independently matched at **01:14:54.444780 UTC**. No separate dashboard processing field was read.

A later dashboard inspection around **01:20 UTC** showed **Testing 28** and **Production 9**. Exact-time receipt details for that observation are pending; the preceding immutable receipt supplies the precise Testing identity. No Production assignment changed.

The subsequent source correction is commit **`c705a2b49de7cbc6b88a021ea28ff142eda4bf3f`**, pushed to `origin/facebook`. Community actions use callable APIs and explicit eligibility, including hosts whose support-name inventory omits those methods. Profile presentation uses a **48 px picture** and **64 px row**. This source is later than version 28 and is not covered by its runtime verification.

The user explicitly authorized checks. Local validation for this correction passed:

- **152 tests across four suites in 0.378 seconds**. Log SHA-256: `329f711f5a6c6969ff7a3771c7421ba53bcdd2c7eecd1cbbfb98802b3626f0b7`; it retains an initial obsolete-test failure and the later passing rerun.
- **One integrated browser test in 40.668 seconds**.
- The Facebook client build and artifact audit: **421 runtime files**, **4.48 MB** total, **0.58 MB** initial resources, with no Jest gaming-platform SDK, native-module or credential leakage found.

The browser log SHA-256 is `ed398c8de7b5d1bbe7ea26f4419a78fe3df106f3fb1b24f6039cb21e2782f813`; build log SHA-256 is `4a0dfcff4811c4acb924ab6b21adb44ee8946fdcd1e09737233d207cf4a2ebcd`. These local results do not establish hosted behavior. Firebase source, configuration and provider server modules remain preserved.

The correction and prepared documentation were packaged from clean source **`afa778b3e706e868b0685b4614f5b5f9e573d23e`** and uploaded once at **01:22:12.245 UTC** as **version 29**, bundle **`30115973488010814`**. Its [acceptance receipt](facebook-testing-version-29-2026-11-29.json) binds archive SHA-256 **`5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2`**, **2,856,402 bytes**, **423 ZIP entries** and **421 runtime files**.

All 421 independently fetched runtime files matched at **01:23:13.777811 UTC**, each HTTP 200. After selecting Testing and confirming, the fresh dashboard at **01:23:42.948 UTC** showed exact **Testing 29 / 30115973488010814** and unchanged **Production 9 / 29168977262783270**. SDK selection remained **8.0 [Network Enabled Zero Permissions]**. Quality Review was **Unknown**, not approved; a separate processing field and provider ZIP-container hash were not read. The sanitized receipt includes hashes for the complete private comparison and dashboard record, excluding the private Play URL query.

The canonical `facebook:draft accept` command accepted this exact archive and bundle. No retransmission, Production promotion, review submission or publication occurred.

## Bounded desktop WEB verification

The [actual-host version 29 report](facebook-web-host-version-29-2026-11-29.md) and [sanitized observation record](facebook-web-host-version-29-2026-11-29.json) establish keyboard input/deletion, Profile access, real Activity overlays and their removal, native Play with friends cancellation, eligible Settings controls and normal Quit. Activity's picture frame measured **48 × 48 px** and its name frame **244 × 64 px**, inside a **300 × 64 px** row. Follow our page, Join our group and Add to home screen were enabled after eligibility settled; none was invoked.

The first load remained at Loading 100%; one normal reload recovered. The cause remains unknown. The native chooser required its explicit Close control after Escape closed only the underlying game surface. Cancellation sent nothing, and controls recovered. Normal Quit reached Gaming with zero game iframes; owned verification tabs were closed.

These checks did not establish genuine hidden/resume, new progress writes, post-Quit relaunch, actual community follow/join, social delivery or complete submission acceptance. The temporary blank-tab check left the game document visibly `visible`. No SDK replacement or lifecycle simulation was used. Version 28 observations retain their separate historical scope.

## Materials and remaining work

The [existing media](../assets/README.md) remains available. Local metadata confirms 1024 × 1024 and 16 × 16 icons, 1600 × 300 cover, 1200 × 627 banner and a silent H.264 1280 × 720 gameplay preview lasting 28 seconds at 30 fps. Earlier evidence records Meta acceptance. Fresh dashboard inspection confirmed the 1600 × 300 cover and 1200 × 627 banner; other banner sizes displayed Upload Image without an observed mandatory designation. The older preview remains actual hosted footage, not current-candidate acceptance.

The saved listing read at **01:26:50.949 UTC** confirmed the tagline **“Crack the clues. Find the word.”**, publisher **Roobs World Limited**, category **Trivia & Word**, and an appropriate game description explicitly saying purchases are unavailable in the current Testing build. The existing copy was preserved. The private details receipt has SHA-256 `75cdbd40987572fc024b55c1452a811679db903cd462797438bc27b65dbecbb7`.

The [public-disclosure check](facebook-published-disclosures-2026-11-27.md) confirms the dedicated Facebook privacy notice and Terms were rendered on 27 November.

The fresh audience dashboard at **01:20:47 UTC** showed **App Details Compliance: Complete**, with the game not aimed at children under 13, but **Age Rating Verification: Incomplete** and **No IARC Certificate Found**. United Kingdom and an IARC contact email are saved. The private audience receipt has SHA-256 `cde0ded03a32b9fb929e50308ec79a293a74d8229b8ca678e71798ec57474c11`. Owner decisions remain 13+ and retaining historical content themes with accurate rating answers; no certificate or completed questionnaire is claimed.

The [rating preparation notes](facebook-rating-content-notes-2026-11-29.md) now include authorized read-only inventory and semantic review of **1,731 live clue/answer records across 16 locales** at **01:23:45 UTC**. The review found factual written war/injury, alcohol and bingo-style Tombola references, among other ordinary content. It separates these from depicted violence, playable gambling, sexual content and frightening pictures/sounds. This bounded agent review does not cover future generated content or replace the questionnaire, applicable media review or issued certificate. No database or backend change resulted.

## IARC questionnaire review preview

The questionnaire was filled from the audited corpus and advanced using **Next** to the **Rating Certificate** review screen at **01:35:39.229 UTC**. The private preview receipt has SHA-256 `53a40d75742c8fe2096012014809815126429efe0427c8847153b1c3214583d5`. Its Terms of Use/age-of-majority checkbox is **false**, **Finished** was never clicked, and the receipt contains no certificate links. No final certificate or certificate ID has been verified.

The literal positive interpretation of other games that use and reward in-game currency, reflecting earned game coins and coin-funded retries, produced preview **ACB Restricted** with **Simulated Gambling**, and **IGRS 18+** with **Gambling**. That question's application to this puzzle economy needs clarification. The Italian Tombola clue is a separate written gambling-theme reference; the review found no playable Tombola/bingo or casino simulation. Do not infer that the preview proves a gambling game exists.

The violence answers identified written references to realistic historical human warfare, but the generated summary also says **“Reactions to violence are depicted realistically.”** The actual content has no depicted attacks or victim reactions. This mismatch needs question-specific clarification rather than an invented depiction or arbitrary answer changes to reduce a rating. The preview's categories are not recorded here as issued or published classifications.

The [submission packet](../facebook-web-submission.md#iarc-review-preview-and-prepared-clarification) contains an unsent clarification describing both the earned-coin/retry mechanic and the references-only historical/Tombola content. No clarification message, Terms acceptance or final certification was submitted.

Open work includes recovery of a usable Meta authentication route, completion/readback of the business correction and partner application, reconciliation of disabled review controls and Zero Permissions/public-access requirements, clarification of the IARC preview interpretations before certification, support/privacy/safety operator assignment, approved retention operations, and applicable WEB acceptance on the final candidate. Commerce is disabled, tournaments were removed, and optional bot/cross-play/stored-content features retain their separate prerequisites. Missing optional APIs are not invented to complete an inventory.

The owner-authorized test-upload scope does not authorize Production promotion, review submission or publication. This record remains open for later exact-candidate and dashboard evidence.
