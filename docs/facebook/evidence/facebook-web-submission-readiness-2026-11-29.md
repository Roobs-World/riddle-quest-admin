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

The expanded application showed empty email, business-description, off-platform-link and Apple Team ID fields. It still inherited the old business address and website. The previously documented absence of an Apple Developer Team ID remains; the form's FAQ link again redirected to an overview. This does not establish whether the Apple field is mandatory for a web-only application.

The owner explicitly confirmed **3 Wherry Way, Dobwalls, Liskeard, PL14 4NS** and **https://roobsworld.com** for the business correction. That resolves the earlier missing-confirmation issue for those details. It does not establish that Meta saved them. Business Settings now requires phone verification, which remains pending in this interim record. No phone number, verification code, tax identifier, banking data or certification is retained here.

The private expanded-form receipt has SHA-256 `cce14ed024df897251e74221d13dc908eb22cb23b6b8cfad9197b791d90afc00`. The prepared [WEB packet](../facebook-web-submission.md) contains current game copy and reviewer instructions; draft text in a repository file does not establish persistence in Meta.

The current [Approved Partner Program guide](https://developers.facebook.com/documentation/games/launch/approved-partner-program), read through the browser, requires partner acceptance before going live and lists business/contact information, a description, and links to games on gaming websites or mobile stores. It does not list an Apple Team ID. This documentary omission does not establish the legacy form's actual validation behavior. Cross-Play Management remains **Not Linked**; no association was created.

## Reconciled upload and newer local source

[Version 28](facebook-testing-version-28-2026-11-29.json) was reconciled without retransmission. The receipt binds source `354680fd8ad659c908df64bb35f91b548054457f`, bundle `30314469244823891` and archive SHA-256 `4a4a7b1c45b3ebb2712d9c4c6c97aa622889eb2eeb1af3af19fde965827ba15d`. Its exact Testing assignment was observed at **01:04:42.532 UTC**, and all **421** runtime files independently matched at **01:14:54.444780 UTC**. No separate dashboard processing field was read.

A later dashboard inspection around **01:20 UTC** showed **Testing 28** and **Production 9**. Exact-time receipt details for that observation are pending; the preceding immutable receipt supplies the precise Testing identity. No Production assignment changed.

The subsequent source correction is commit **`c705a2b49de7cbc6b88a021ea28ff142eda4bf3f`**, pushed to `origin/facebook`. Community actions use callable APIs and explicit eligibility, including hosts whose support-name inventory omits those methods. Profile presentation uses a **48 px picture** and **64 px row**. This source is later than version 28 and is not covered by its runtime verification.

The user explicitly authorized checks. Local validation for this correction passed:

- **152 tests across four suites**.
- **One integrated browser test in 40.668 seconds**.
- The Facebook client build and artifact audit: **421 runtime files**, **4.48 MB** total, **0.58 MB** initial resources, with no Jest gaming-platform SDK, native-module or credential leakage found.

These local results do not establish hosted behavior of the newer source. Its exact immutable package, upload, Testing assignment and provider-file comparison must be recorded separately before it replaces version 28 in the submission packet. Firebase source, configuration and provider server modules remain preserved.

## Materials and remaining work

The [existing media](../assets/README.md) remains available. Local metadata confirms 1024 × 1024 and 16 × 16 icons, 1600 × 300 cover, 1200 × 627 banner and a silent H.264 1280 × 720 gameplay preview lasting 28 seconds at 30 fps. Earlier evidence records Meta acceptance; this local inspection does not certify a current dashboard media readback.

The [public-disclosure check](facebook-published-disclosures-2026-11-27.md) confirms the dedicated Facebook privacy notice and Terms were rendered on 27 November.

The fresh audience dashboard at **01:20:47 UTC** showed **App Details Compliance: Complete**, with the game not aimed at children under 13, but **Age Rating Verification: Incomplete** and **No IARC Certificate Found**. United Kingdom and an IARC contact email are saved. The private audience receipt has SHA-256 `cde0ded03a32b9fb929e50308ec79a293a74d8229b8ca678e71798ec57474c11`. Owner decisions remain 13+ and retaining historical content themes with accurate rating answers; no certificate or completed questionnaire is claimed.

Open work includes completion and readback of the business correction and partner application, reconciliation of disabled review controls and Zero Permissions/public-access requirements, current rating confirmation, support/privacy/safety operator assignment, approved retention operations, and applicable WEB acceptance on the final candidate. Commerce is disabled, tournaments were removed, and optional bot/cross-play/stored-content features retain their separate prerequisites. Missing optional APIs are not invented to complete an inventory.

The owner-authorized test-upload scope does not authorize Production promotion, review submission or publication. This record remains open for later exact-candidate and dashboard evidence.
