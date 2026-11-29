# Facebook WEB submission readiness — 29 November 2026

App **1748953042991569**, Riddle Quest. The owner authorized deployment and release, and exact **version 29 is now Production**, with its complete provider ZIP verified against the accepted artifact. The app remains **Unpublished**. This record preserves earlier Testing observations and the current release gates; it does not claim complete launch readiness or public publication.

## Current review state

**Current at 03:16:26 UTC:** the owner-submitted general Meta App Review is **Pending**, submission `1748953122991561`, `is_pending: true`, submitted at **03:15:21 UTC**, with no completion timestamp. The [current observation](facebook-owner-app-review-pending-2026-11-29.md) supersedes the earlier `UNSUBMITTED` / `is_pending: false` contradiction. It does not establish public approval. The product-review dashboard at 03:16:26.333 UTC still showed Partner, Policy and Quality **Not Submitted**, Business Verification Verified and In App Ads Approved, with both submission controls disabled. Publish still showed **Unpublished** and outstanding App Review, data-handling and business-approval gates.

**Earlier observations retained below:** the live Meta connector had reported compliant with no required actions, and privacy-policy/business-verification prerequisite checks passed. Requirements said `can_submit: false` because a previous review was ongoing, while status said `UNSUBMITTED` / `is_pending: false`. Those historical contradictory responses are no longer the current general-review status.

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

Both **Create submission** and **Submit Review** exposed `aria-disabled="true"`. Neither control was used to submit. At that earlier observation, product-specific statuses and the general connector contradiction were distinct; Business Verified and Ads Approved do not satisfy the other review rows.

The private product-review receipt has SHA-256 `caa75ba6c20849930c598f1f2a3b7ec365c31be4151cc74fca7db0a0f2fb224c`. Raw receipts remain outside the repository because dashboard pages may contain account or business details.

The fresh connector read at **01:45 UTC** returned the exact **Instant Games Zero Permission Access** permission with `standard_access: true`, `advanced_access: false`, tier `BASIC`, `in_current_submission: true`, and empty `eligible_actions`, `requirements` and `prerequisite_permissions`. The generic privilege row separately reported `REJECTED`, `is_live: false` and `access_level: none`, with no populated rejection-reason maps. Preserve that inconsistency: permission-specific role access is present, but advanced public access is not approved. The responses supply no rejection cause, and no extra permission was requested. Existing compliance, business verification and ads approval do not override this permission state.

## Partner application and business correction

The initial expanded application showed empty email, business-description, off-platform-link and Apple Team ID fields and inherited the old business address and website. The previously documented absence of an Apple Developer Team ID remains; the form's FAQ link again redirected to an overview. This initial observation does not establish whether the Apple field is mandatory for a web-only application.

The owner explicitly confirmed **3 Wherry Way, Dobwalls, Liskeard, PL14 4NS** and **https://roobsworld.com** for the business correction, and authorized replacing the old phone with the current number. Desktop Business Settings kept a disabled verification field naming the existing number ending **6052**. The desktop contact-add flow offered existing-number SMS/WhatsApp routes ending **6052** or **4531**. These observations describe the desktop block; the trusted mobile route below subsequently reached verification of the new number.

The signed-in Facebook app on the connected phone accepted a normal contact-add request for the owner's number ending **0345** without the old-number challenge. At **01:57:30 UTC**, the displayed recipient was checked against the supplied number, including the correct UK country code. The owner reported that no SMS had arrived. One normal **Resend code** click at approximately **01:58:37 UTC** changed that button from enabled to disabled. That historical screen retained the text-message instruction, empty confirmation field and disabled Next button; no error, countdown, voice option or alternate method was visible. This established a verification request, not SMS delivery or a saved contact.

The owner later reported an unfamiliar-device restriction and explicitly **stopped security work**. Further phone-number/password attempts are outside the continuing release task. No saved phone/contact or business-field correction is established; old methods and two-factor settings remain intact. Full phone numbers, codes, tax identifiers and banking data are excluded from this record. Continue other authorized release work that does not depend on this stopped security work.

A subsequent inspection used the existing authenticated Chrome session to open the normal **Business info → Edit** form. All fields and Save were disabled. No authentication popup appeared, no fields were modified and no new codes were requested. The old Lichfield address, website and phone remain saved. No cause for the disabled form or successful business correction is inferred, and the owner's stop on account-security work remains in effect.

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

That initial session did not establish genuine hidden/resume, new progress writes, post-Quit relaunch, actual community follow/join, social delivery or complete submission acceptance. The temporary blank-tab check left the game document visibly `visible`. No SDK replacement or lifecycle simulation was used. Version 28 observations retain their separate historical scope.

The later [version 29 new-save report](facebook-web-save-version-29-2026-11-29.md) and [sanitized observations](facebook-web-save-version-29-2026-11-29.json) accept a separate ordinary win and persistence journey. A fresh launch at **01:39:26.724 UTC** restored **1,610 coins** and the PEACOCK puzzle. After a correct answer and Next Level, the game displayed the OSTRICH puzzle, empty board and **1,645 coins** at **01:39:49.145 UTC**. Normal Quit reached Gaming with zero game iframes. A new exact-version launch at **01:40:36.902 UTC** restored that new puzzle and **1,645 coins**, followed by another normal Quit and owned-tab cleanup.

Both launches in the desktop save journey completed without a reload. The earlier Loading 100% observation and use of one reload retain their unknown cause; no claim is made that a reload was necessary. This accepts one acknowledged new-progress/balance save, without independently tracing a server receipt or reward formula.

The subsequent [Android-hosted WEB report](facebook-android-web-version-29-2026-11-29.md) and [observations](facebook-android-web-version-29-2026-11-29.json) identify exact version 29 before play and after relaunch on a Samsung SM-S901U with Android 16 and the Facebook app. The game restored desktop OSTRICH/**1,645 coins**. Entering **O**, going to Android Home and returning through Recents retained the unsubmitted letter, clue and balance. Touch input completed OSTRICH; Next Level reached BUTTON/**1,670 coins**, and normal Quit/fresh launch restored that progress. Final in-game Quit returned to Facebook's main activity.

This establishes a genuine OS background/return and one desktop-to-phone restoration/save journey on that host. It does not measure `document.visibilityState`, SDK callback ordering or audio, establish every Android host, or inspect conflicting multi-device writes. Genuine desktop hidden/resume remains unverified. No native game was built or installed, and no backend changes resulted.

## Saved reviewer instructions

The initial Meta Basic settings **Testing instructions for Web** were saved and reopened at **01:43:18.889 UTC**. The footer displayed **Autosaved 1:42 AM Nov 29**. This historical receipt has SHA-256 `8a2bf1420d67da2025e21f9178629d4c6b2e123f8f9a3a5ee859ae17c81b5d9c`.

Those earlier instructions identified Testing **29**, bundle **30115973488010814**, and **https://fb.gg/play/1748953042991569**. They recorded Facebook Login **No**, no separate game password, Graph permissions request, paid membership or purchase code; Classic/Daily, Quit/relaunch, Profile, social cancellation and eligible-ad steps; and free play. The optional geography field was untouched.

After promotion, the same field was updated, saved and reopened at **02:39:46.166 UTC**. Its current text now identifies **Production 29 / bundle 30115973488010814**, the same accepted bytes previously tested, and an authorized app-role account while the app remains unpublished. It explicitly says purchases are disabled in Production 29, without promising a current Testing assignment. The private current receipt has SHA-256 `ee41c48a01d6254d94242d4c55abfa5ee846fd87a901feab7f063dec5a4d3d69`. No review was submitted by either instructions update.

## Materials and remaining work

The [existing media](../assets/README.md) remains available. Local metadata confirms 1024 × 1024 and 16 × 16 icons, 1600 × 300 cover, 1200 × 627 banner and a silent H.264 1280 × 720 gameplay preview lasting 28 seconds at 30 fps. Earlier evidence records Meta acceptance. Fresh dashboard inspection confirmed the 1600 × 300 cover and 1200 × 627 banner; other banner sizes displayed Upload Image without an observed mandatory designation. The older preview remains actual hosted footage, not current-candidate acceptance.

The saved listing read at **01:26:50.949 UTC** confirmed the tagline **“Crack the clues. Find the word.”**, publisher **Roobs World Limited**, category **Trivia & Word**, and an appropriate game description explicitly saying purchases are unavailable in the current Testing build. The existing copy was preserved. The private details receipt has SHA-256 `75cdbd40987572fc024b55c1452a811679db903cd462797438bc27b65dbecbb7`.

The [public-disclosure check](facebook-published-disclosures-2026-11-27.md) confirms the dedicated Facebook privacy notice and Terms were rendered on 27 November.

The earlier audience dashboard at **01:20:47 UTC** showed **App Details Compliance: Complete**, with the game not aimed at children under 13, but **Age Rating Verification: Incomplete** and **No IARC Certificate Found**. United Kingdom and an IARC contact email were saved. Its private receipt has SHA-256 `cde0ded03a32b9fb929e50308ec79a293a74d8229b8ca678e71798ec57474c11`. This historical rating status was superseded by the owner-authorized certificate issuance recorded below.

The [rating preparation notes](facebook-rating-content-notes-2026-11-29.md) now include authorized read-only inventory and semantic review of **1,731 live clue/answer records across 16 locales** at **01:23:45 UTC**. The review found factual written war/injury, alcohol and bingo-style Tombola references, among other ordinary content. It separates these from depicted violence, playable gambling, sexual content and frightening pictures/sounds. This bounded agent review does not cover future generated content or replace the questionnaire, applicable media review or issued certificate. No database or backend change resulted.

## IARC corrected review preview

The initial **01:35:39.229 UTC** Rating Certificate preview used a literal positive answer for other games using/rewarding currency and displayed Australia Restricted/Simulated Gambling. That interpretation and preview are **superseded**, not the current result. Their private receipt remains SHA-256 `53a40d75742c8fe2096012014809815126429efe0427c8847153b1c3214583d5`; Terms was unchecked and no certificate was finalized.

The [official Australian Classification Board FAQ, page 2](https://www.classification.gov.au/sites/default/files/documents/game-guidelines-for-gambling-like-content-faq.pdf) defines simulated gambling using an interactive gambling-like service, a stake, a randomized outcome and possible loss of the stake. Applying those combined criteria to ordinary skill-puzzle retries resolves the overbroad currency interpretation. At **01:47:23.891 UTC**, the draft's other-games/currency checkbox was corrected to **false**; **gambling themes true / not prominent** remained for Italian Tombola trivia, and playable bingo/casino remained **false**. Corrected-response receipt SHA-256: `70c8279dd05958c301e97a8ef3fd4474c13b67e0abe72d83f1615286b41cad7d`.

At **01:46:55.483 UTC**, the actual IARC form help (`/Demo/Help/454`, **Reactions → Realistic**) explicitly included **descriptions of violence in a real-world setting**. Historical text therefore supports **Realistic + Referred to**. The automatically generated summary's wording about realistic reactions is interpreted under that definition, not as a claim of visible attacks or victim reactions. The earlier N/A concern is resolved. Private help receipt SHA-256: `c60acdb9032463a721805e07977e9794f78d599bea210bd4ab65600f7b9a8ad6`.

The corrected review preview at **01:47:35.844 UTC** has private receipt SHA-256 `a00f0301244ffd6438494ab3b51f00a6e1d97e4c42ba5b2d9feeba6b7c71a610` and displays:

| Rating system | Provisional preview category | Displayed descriptors |
| --- | --- | --- |
| ACB / Australia | Parental guidance | Mild Gambling Themes; Online Interactivity and Chat |
| ClassInd / Brazil | All ages | None displayed |
| DGSC / Taiwan | Parental Guidance 15 | Violence; Tobacco and Alcohol; Card or Casual Games |
| ESRB / United States and Canada | Everyone 10+ | Violent References; Alcohol Reference |
| Gmedia / Saudi Arabia | 16 | None displayed |
| GRAC / South Korea | For ages 15 and above | Drug, Alcohol and Tobacco Reference |
| IGRS / Indonesia | 18+ | Gambling |
| PEGI / Europe | PEGI 3 | None displayed |
| USK / Germany | 6+ | Abstract Violence |
| RARS / Russian Federation | 12+ | Violence; Gambling |
| Generic / Other Regions | 3+ | None displayed |

The preview also displayed **Users Interact**. At that preview step, Terms/age-of-majority acceptance was **false**, Finished had not been clicked and no certificate links were present. Those preview-only observations retain their timestamp; authorized issuance followed. The [rating notes](facebook-rating-content-notes-2026-11-29.md) retain the mechanic, content and interpretation evidence.

## Issued certificate and post-certificate review gates

The owner explicitly confirmed age of majority, accepted the IARC Terms and authorized issuance. The checkbox was then checked and **Finished** selected. Meta returned **Age Rating Verification: Complete** and certificate ID **`11f7bd19-cdac-8b0b-8e10-3fcdc4fca437`** at **01:49:31.554 UTC**. Fresh navigation at **01:49:44.862 UTC** confirmed the same ID and Complete status. The [sanitized certificate record](facebook-iarc-certificate-2026-11-29.json) retains both hashes: `f91699fb852b95db2f60085b62cb65b37af13ad808dcf5c4446112b51e0b5d26` for attachment and `0496c61b65c8e4b94334a3dd988e75551bb40ae73830f25a278522645234e16f` for durable readback.

Meta's final table displayed ESRB **Everyone 10+ / Violent References, Alcohol Reference**; DGSC **Parental Guidance 15**; ACB **Parental guidance / Mild Gambling Themes, Online Interactivity and Chat**; Generic **3+**; USK **6+ / Abstract Violence**; ClassInd **All ages**; and PEGI **3**. Every displayed row included **Users Interact**. Saudi Arabia, South Korea, Indonesia and Russia were observed only in the earlier preview and were not rendered in this final Meta table; no final Meta classification for those rows is inferred.

The product-review dashboard at **01:50:15.029 UTC**, after certificate attachment, still showed Approved Partner Program, Policy and Quality **Not Submitted**, with **Create submission** and **Submit Review** both `aria-disabled="true"`. Business remained Verified and Ads Approved. The private receipt has SHA-256 `f314e3c7942691a2a6bf1a88a888c51e8d4aff7af4f843dadc3383e4e63cef95`. A fresh connector check retained the `can_submit: false` previous-review explanation versus `UNSUBMITTED`/`is_pending: false` contradiction. Certificate completion did not resolve or identify the cause of these review gates.

The age-rating certificate step is complete. At that stage no Meta game-review submission, Production promotion or publication had occurred. The later owner-authorized Production assignment below supersedes that historical deployment state. Commerce remains disabled, tournaments were removed, and optional bot/cross-play/stored-content features retain their separate prerequisites.

## Authorized Production promotion and current Publish gates

The owner explicitly requested deployment and release on Facebook. The accepted **version 29 / bundle 30115973488010814** was promoted through **Push to production → Confirm**. Fresh navigation at **02:27:38.683 UTC** confirmed exact Production 29, replacing Production 9. At **02:27:43.040923 UTC**, the ZIP linked from that Production row downloaded with HTTP 200; all **2,856,402 bytes** matched the retained accepted archive and SHA-256 `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2`. The canonical promotion receipt was recorded at **02:28:18.482 UTC**. See the [production report](facebook-production-version-29-2026-11-29.md) and [sanitized receipt](facebook-production-version-29-2026-11-29.json).

This used the existing accepted bytes. No new build, upload, test/gameplay run, Firebase deployment, configuration change or provider-server change occurred during promotion verification. Prior desktop/Android gameplay evidence retains its pre-promotion scope; only documentation/evidence differs between repository HEAD and the artifact source.

The fresh **Publish** page at **02:29:58.256 UTC** showed **Unpublished**, **Game is not visible**, and **Game is not set to live**. It explicitly said the game had not been reviewed and was available only to developers/testers, and that the associated business was not approved to develop on Instant Games. It also exposed **Data handling questions** as a prerequisite for permission access. **Publish** had `aria-disabled="true"`. Private receipt SHA-256: `f2e6b10ebcea205db82d4f5d9286b89dd35a0cd69cb3b53a121447702db90ed0`.

Production assignment is complete and public release is authorized, but app publication remains blocked by those provider prerequisites. Data-handling preparation continues from verified operational facts; unknown answers are not guessed, and no completed questionnaire is claimed here. Business/partner correction, game-review/public-access requirements, support/privacy/safety ownership, retention operations and remaining applicable WEB acceptance retain their recorded limits. Account security work is stopped at the owner's request, not awaiting another phone/password attempt. No Meta game-review submission or public publication is established by this record.

The fresh post-production review page at **02:32:02.213 UTC** still showed Approved Partner Program, Policy and Quality **Not Submitted**, with Create submission and Submit Review disabled. Private receipt SHA-256: `966b70f0abb590514c38522a8be59326fc742d793c159b04898b8549dc6f991c`. Production assignment did not itself approve or submit those reviews.

## Data-handling draft preparation

The data-handling card was expanded using its clickable chevron; the form was available, not empty or broken. Allowed-use agreements were accepted for five **pre-existing listed** features: Instant Games Zero Permission Access, email, gaming_profile, gaming_user_picture and gaming_user_locale. This acknowledgment did not add permissions and is not evidence that the client uses the listed legacy profile APIs.

The form autosaved a draft identifying **Roobs World Limited**, **United Kingdom**, as controller. The owner explicitly confirmed the existing **No national-security disclosures in the last 12 months** answer and the declared policy of documenting authority requests and response reasoning. These are owner-confirmed declarations, not facts inferred from the code. **Submit was not clicked.**

The [processor and country inventory](facebook-data-handling-inventory-2026-11-29.md) records the source/deployment evidence and primary vendor sources. Google/Firebase/Cloud services and the deployed Vercel/Supabase notification-manager path must be accounted for; the latter handles a derived recipient hash. It separately records consent-gated Google Analytics and minimized Sentry diagnostics without claiming raw Meta identifiers were sent to either. Public sources do not establish this app's complete processing-country or contractual-entity list. Actual account contracts, selected service regions and applicable support, logging, backup and subprocessor locations remain unresolved; a selected infrastructure region alone cannot resolve worldwide access.

The processor Edit was cancelled, leaving the existing **Google Analytics / United States / United Kingdom** entry unchanged. No processors or unsupported country answers were added, and this entry cannot be certified complete. **Final Submit was not clicked.** The private final-draft receipt at **02:43:03.126 UTC** has SHA-256 `4f4047178cac4bbd39b8d566852ddfa5e10a34dff2224183644f3f7f77b6a4ba`. The owner-confirmed controller and authority-request declarations above remain draft preparation, not a submitted questionnaire.

## Default Production route after promotion

The [default-link launch record](facebook-production-default-launch-2026-11-29.md) and [sanitized observations](facebook-production-default-launch-2026-11-29.json) show that the ordinary `https://fb.gg/play/1748953042991569` link, without a forced version query, resolved exact **version 29 / bundle 30115973488010814** at **02:44:33.071 UTC**. Loading 100% was visible; one normal reload was used at **02:44:49.726 UTC**. Let's Play appeared at **02:45:19.455 UTC**, and Classic restored **1,670 coins / BUTTON** at **02:45:25.304 UTC**. Normal Quit completed at **02:45:45.784 UTC**, leaving no game player or bundle frame.

No answer was entered or advanced and no social, ad, purchase, notification or security action was taken. This bounded post-promotion check establishes default routing and saved-state restoration for the authenticated role account. It does not establish public availability, a clean first load without reload, or whether the reload was necessary. The startup delay's cause remains unresolved; the earlier full acceptance retains its original scope.

Fresh navigation to **Publish** at **02:47:19.629 UTC** reconfirmed **Unpublished**, developer/tester-only access, an unapproved Instant Games business, required data-handling questions and `aria-disabled="true"` on Publish. The private final-readback receipt has SHA-256 `7025d9e0b3425eff8d01f025bcc7735189565f5ae639e917d225526e49c223c7`. The successful role-account launch did not remove those publication gates.
