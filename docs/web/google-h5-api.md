# Standalone web APIs and Google H5 ads

The public standalone game uses browser storage and lifecycle APIs directly. Its local classic/daily gameplay does not require an external hosting SDK. The optional Google H5 Games Ads integration is implemented in `GoogleH5Ads.ts` but excluded from the current disabled artifact. An installed adapter is not evidence of approval or served ads.

Official sources checked on 30 November 2026:

- [Google H5 signup](https://developers.google.com/ad-placement/docs/signup): AdSense approval and separate H5 product access are required; access is not guaranteed.
- [AdSense H5 script setup](https://support.google.com/adsense/answer/9955214?hl=en): the official loader is `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js`, configured with the actual publisher client. Queue functions initialize adConfig/adBreak.
- [adConfig](https://developers.google.com/ad-placement/apis/adconfig): sound, preload strategy and readiness. This local client is silent, so it reports sound off.
- [adBreak](https://developers.google.com/ad-placement/apis/adbreak): browse placements fit the player's return to the menu after a result. beforeAd must pause/mute synchronously; afterAd restores lifecycle; adBreakDone completes the operation even when no ad appears.
- [Readiness](https://developers.google.com/ad-placement/docs/manual-sequence): initialization can fail or be delayed. This implementation never blocks initial game rendering and requests no placement before onReady.
- [Google CMP requirements](https://support.google.com/adsense/answer/13554116?hl=en) and [TCF guidance](https://support.google.com/adsense/answer/9999955?hl=en): certified consent integration is required for applicable traffic; Google Advertising Products uses vendor ID 755. [Publisher TCF integration](https://support.google.com/adsense/answer/9804260) describes purpose legal bases and publisher restrictions.

## Current artifact

`ads.config.json` is explicitly disabled because approved publisher/site/H5 and consent evidence have not been provided. No environment flag, guessed publisher ID or default consent enables ads. The build uses a literal disabled compile-time flag to eliminate the Google adapter, its URLs and consent code. Artifact auditing rejects all Google ads markers in this mode. Its CSP denies runtime network connections and frames. The privacy-policy link is ordinary user-initiated navigation.

Local saves, 16-language content, classic/daily play, achievements and in-game earned coins work independently of ads. No rewards, payment, test-ad mode or commerce APIs are implemented. Earned game coins never represent ad rewards.

## Future approved configuration

Do not enable ads by changing a boolean. Supply actual approved publisher/site records and the Google-generated CMP bootstrap, review them, commit them, and retain their hashes. `readWebAdsConfiguration` requires these fields when status is approved:

- `publisherId`: actual ca-pub identifier; `siteOrigin`: exact approved public HTTPS origin.
- `approvalEvidenceFile` under `docs/web/`, and its SHA-256 in `approvalEvidenceSha256`.
- `consentBootstrapFile` under `platforms/web/web/config/`, and its SHA-256 in `consentBootstrapSha256`.

The approval evidence JSON must match publisherId/siteOrigin and truthfully record `adsenseApproved`, `h5AccessApproved`, `siteApproved`, `certifiedCmpReviewed`, `worldwideExplicitConsent` and `withdrawalUiReviewed`. These are retained operator-reviewed evidence, not automated claims of Google's approval. No approved example with fabricated identifiers is supplied.

This initial adapter uses a conservative global explicit-opt-in policy: the configured CMP must offer the corresponding choice everywhere. Runtime starts with consent false, subscribes through TCF addEventListener, and requires successful loaded/user-completed consent with Google vendor consent and affirmative purpose consents for 1, 2, 3, 4, 7, 9 and 10. It does not infer consent from absent data, geography or legitimate interest. The Google tag also consumes the CMP's signals; this local gate is not a complete consent-policy validator. Missing, denied, withdrawn or failed consent prevents new placement requests. Missing CMP availability leaves the game playable without ads.

After approval, review the actual CMP bootstrap and all applicable regional choices, privacy text and withdrawal UI, then inspect the approved artifact on its approved origin. Other origins remain ad-free. The current build/evidence verifies only disabled mode; no Google approval, CMP deployment, hosted ad behavior, revenue or production test-ad claim has been made.
