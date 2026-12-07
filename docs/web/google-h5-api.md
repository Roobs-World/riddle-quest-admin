# Standalone web APIs and Google H5 ads

The public standalone game uses browser storage and lifecycle APIs directly. Guest play uses the full shared UI on browser-local saves. Optional online accounts, canonical multiplayer and Stripe have their own configuration; they do not grant advertising permission. The optional Google H5 Games Ads integration is implemented in `GoogleH5Ads.ts` but excluded from the current disabled artifact. An installed adapter is not evidence of approval or served ads.

Official API sources rechecked on 6 December 2026:

- [Google H5 signup](https://developers.google.com/ad-placement/docs/signup): AdSense approval and separate H5 product access are required; access is not guaranteed.
- [AdSense H5 script setup](https://support.google.com/adsense/answer/9955214?hl=en): the official loader is `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js`, configured with the actual publisher client. Queue functions initialize adConfig/adBreak.
- [adConfig](https://developers.google.com/ad-placement/apis/adconfig): sound, preload strategy and readiness. The full game plays music. The adapter snapshots actual target media playback before the temporary ad pause and reports sound on/off for each request.
- [adBreak](https://developers.google.com/ad-placement/apis/adbreak): next placements fit the player's explicit Next action after a saved, acknowledged single-player result. beforeAd must pause/mute synchronously; afterAd restores lifecycle; adBreakDone completes the operation even when no ad appears.
- [Readiness](https://developers.google.com/ad-placement/docs/manual-sequence): initialization can fail or be delayed. This implementation never blocks initial game rendering and requests no placement before onReady.
- [Google CMP requirements](https://support.google.com/adsense/answer/13554116?hl=en) and [TCF guidance](https://support.google.com/adsense/answer/9999955?hl=en): certified consent integration is required for applicable traffic; Google Advertising Products uses vendor ID 755. [Publisher TCF integration](https://support.google.com/adsense/answer/9804260) describes purpose legal bases and publisher restrictions.

## Current artifact

`ads.config.json` is explicitly disabled because approved publisher/site/H5 and consent evidence have not been provided. No environment flag, guessed publisher ID or default consent enables ads. The build uses a literal disabled compile-time flag to eliminate the Google adapter, its URLs and consent code. Artifact auditing rejects all Google ads markers in this mode. The ad-free build retains its separate configured online-services CSP; disabling ads does not disable independently configured identity or gameplay services. The privacy-policy link is ordinary user-initiated navigation.

Local saves, 16-language content, classic/daily play, achievements and in-game earned coins work independently of ads. The Google integration has one interstitial (`next`) and one rewarded (`reward`) placement for guests, and no production test-ad mode. Online commerce is separate; ad rewards never grant coins.

## Future approved configuration

Do not enable ads by changing a boolean. Supply actual approved publisher/site records and the Google-generated CMP bootstrap, review them, commit them, and retain their hashes. `readWebAdsConfiguration` requires these fields when status is approved:

- `publisherId`: actual ca-pub identifier; `siteOrigin`: exact approved public HTTPS origin.
- `approvalEvidenceFile` under `docs/web/`, and its SHA-256 in `approvalEvidenceSha256`.
- `consentBootstrapFile` under `platforms/web/web/config/`, and its SHA-256 in `consentBootstrapSha256`.

The approval evidence JSON must match publisherId/siteOrigin and truthfully record `adsenseApproved`, `h5AccessApproved`, `siteApproved`, `certifiedCmpReviewed`, `worldwideExplicitConsent` and `withdrawalUiReviewed`. These are retained operator-reviewed evidence, not automated claims of Google's approval. No approved example with fabricated identifiers is supplied.

This initial adapter uses a conservative global explicit-opt-in policy: the configured CMP must offer the corresponding choice everywhere. Runtime starts with consent false, subscribes through TCF addEventListener, and requires successful loaded/user-completed consent with Google vendor consent and affirmative purpose consents for 1, 2, 3, 4, 7, 9 and 10. It does not infer consent from absent data, geography or legitimate interest. The Google tag also consumes the CMP's signals; this local gate is not a complete consent-policy validator. Missing, denied, withdrawn or failed consent prevents new placement requests. Missing CMP availability leaves the game playable without ads.

After approval, review the actual CMP bootstrap and all applicable regional choices, privacy text and withdrawal UI, then inspect the approved artifact on its approved origin. Other origins remain ad-free. The current build/evidence verifies only disabled mode; no Google approval, CMP deployment, hosted ad behavior, revenue or production test-ad claim has been made.


## Full-game consumer repair, 6 December 2026

The migration to the full UI had left `beforeResultContinue` declared but unconsumed at `WebPlatformEntry`. The callback now reaches guest `LocalFullGame` → `PlayHostApp` → the normal and recovery victory Next actions in `GameFrameApp`. Startup, Skip, active puzzles, races and automatic result arrival never call it. `createResultContinue` admits one request per current account generation and exact acknowledged outcome, and rechecks ownership after waiting. Unmounting retires the visit. Provisional Classic advance remains possible without an ad.

`WebGuestResultBreak` requires the latest browser-store write to have succeeded, with no later pending or failed write. In-memory completion is insufficient. Signed-in web play receives no ad callback because the current profile contract cannot prove current Premium/ad-free eligibility. Historical `hasPurchasedApp` is not used as a substitute.

`WebLocalPort` owns independent ad, focus, visibility and failure causes. Before requesting a break it synchronously commits the root input gate and `platformPaused` audio gate through React `flushSync`; it no longer searches for an obsolete YouTube root or assumes the full game is silent. Temporary silence never persists a player mute choice. The host bridge retains provider pause when a tab becomes visible and retains browser pause when the provider resumes. Google `adBreakDone`, including no-fill, settles continuation; callbacks after completion cannot pause another round.

A synchronous failure before provider invocation completes without an ad. A throw after invocation is ambiguous: Google may already have scheduled presentation. The runtime retires advertising and replaces the game with the existing translated reload recovery, retaining pause ownership until real provider callbacks. It does not invent dismissal or grants. Disposal cancels CMP discovery and removes its TCF listener; retired consent/readiness cannot re-enable ads.

Behavior tests cover consent, exact origin, readiness, no-fill, duplicate admission, actual sound state, late callbacks, storage failures, ownership retirement, wrapper propagation and independent pause/audio. The disabled build is audited for absent Google code and requests. These checks are source/artifact verification, not Google approval, deployed CMP acceptance or served-ad evidence. The account is under review; H5 access and site/CMP approval remain unverified. No production switch was enabled.

The [6 December candidate receipt](evidence/google-h5-consumer-2026-12-06.json) records the exact source and archive, 51 focused tests, disabled-artifact audit and outstanding approval/hosting gates.

## AdSense account, ad domain and ads.txt, 7 December 2026

The owner chose Google AdSense H5 Games Ads for the web targets that lack their own advertising API: the standalone web game only. Facebook (its own ads API), Jest, Reddit, YouTube, Netflix, Yahoo, portal builds hosted on a provider's CDN and the Android app (AdMob) remain outside this scope. On 7 December the owner asked for both interstitial and rewarded placements; both are implemented and remain disabled until Google approves (see below).

Recorded decisions and completed setup:

| Item | State |
| --- | --- |
| Publisher | `ca-pub-7987225509395106`, as supplied by the owner. AdSense account approval is not yet verified. |
| Planned `siteOrigin` | `https://play.roobsworld.com`, a subdomain of the owner's site `roobsworld.com`, so AdSense reviews one owned site rather than `vercel.app`. |
| Vercel | `play.roobsworld.com` attached to project `riddle-quest-web` on 7 December. Vercel reports ownership verified for the team's `roobsworld.com`. |
| DNS | **Owner action:** the `roobsworld.com` zone is not in any of the owner's Google Cloud projects (Google-managed `ns-cloud-a*.googledomains.com`, probably the registrar's DNS). Add `CNAME play → 4241ab3abec2099c.vercel-dns-016.com.` at the registrar. |
| ads.txt | Live at `https://roobsworld.com/ads.txt` (also `www`) with `google.com, pub-7987225509395106, DIRECT, f08c47fec0942fa0`, deployed by the portfolio production workflow (revision `1c831ed7`). Root-domain ads.txt covers the subdomain. |
| Game origin | `online.config.json` still names `https://riddle-quest-web.vercel.app`. Moving the canonical origin needs a rebuilt and approved web release after DNS resolves. Firebase Auth authorized domains do not list either Vercel origin and were left unchanged. |

Remaining owner steps before `ads.config.json` can leave disabled mode: confirm the AdSense account is approved; add `roobsworld.com` under **Sites** and request review; apply for H5 Games Ads access; publish a certified-CMP **Privacy & messaging** GDPR message for the site and supply its generated code. Then commit the approval evidence and consent bootstrap as described above, build the approved artifact for `https://play.roobsworld.com`, and verify it on that origin. None of these approvals has been observed.

## Interstitial and rewarded placements, 7 December 2026

Both placements serve **guest** play only, from the approved origin, after affirmative CMP consent and SDK readiness. Signed-in web play receives no ads.

| Placement | Google type and name | When | Grants |
| --- | --- | --- | --- |
| Interstitial | `next`, `round-complete-next` | Only from the player's Next action on a saved, acknowledged single-player result. Google's frequency hint stays at 180 seconds, and no break is requested within **90 seconds** of a reward video (the shared Facebook/Android rule). | Nothing |
| Rewarded | `reward`, `attempt-continue-reward` | Only when the player has run out of attempts and taps the existing translated **watch a video for an extra attempt** button, beside the coin continue. | The single extra attempt for that riddle, without spending coins |

The reward flow: the tap calls `adBreak({type: "reward"})`. Google calls `beforeReward(showAdFn)` only when an ad is ready, and the adapter starts it at once because the player has just asked for it. Only `adViewed` counts as earned; `adDismissed`, no-fill (`adBreakDone` without `beforeReward`), consent loss or an SDK error grant nothing. The game stays paused and muted from the request until `adBreakDone`. The shared local services then grant the extra attempt through `grantExtraAttempt`, which checks that the riddle and session token are still current and the continue has not been used. No coins are granted, and the coin price of a continue is unchanged.

Guest progress is a browser-local save without a server economy, so the grant is local. The H5 API has no server-side verification callback. Online, server-authoritative economies never accept this signal.

The shared continue button's compile-time gate now admits the Facebook and standalone web targets (`attemptRecoveryWebTarget`). The button appears only when a target actually supplies the capability: here, an approved and consented web build. The approved-artifact audit now requires the reward markers (`beforeReward`, `adViewed`, `adDismissed`, `attempt-continue-reward`) and still rejects test-ad markers. The disabled artifact still eliminates all Google code; it was rebuilt and audited on 7 December. No approved build exists yet, so no ad has been displayed.
