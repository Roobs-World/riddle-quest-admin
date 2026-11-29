# Facebook WEB Production version 29 — 29 November 2026

The owner explicitly requested deployment and release. The existing accepted **version 29**, bundle **30115973488010814**, was assigned to **Production** through Meta Web Hosting's **Push to production → Confirm** action. The first readback at **02:26:50.772 UTC**, followed by fresh navigation at **02:27:38.683 UTC**, confirmed that exact version and bundle. This replaces the previously observed Production version 9. Quality Review still displayed **Unknown**.

The [sanitized evidence record](facebook-production-version-29-2026-11-29.json) binds both dashboard observations to the artifact and canonical promotion receipt.

## Exact production artifact

At **02:27:43.040923 UTC**, the ZIP linked from the Production 29 row downloaded with **HTTP 200**. Its complete bytes matched the retained accepted archive:

| Property | Verified value |
| --- | --- |
| Source commit | `afa778b3e706e868b0685b4614f5b5f9e573d23e` |
| SHA-256 | `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2` |
| ZIP size | 2,856,402 bytes |
| ZIP entries | 423 |
| Runtime files | 421 |

This verification downloaded and hashed the **provider ZIP container**, rather than inferring its fingerprint from filenames or the earlier 421-file runtime comparison. Signed download and game-launch URLs remain private.

After the successful comparison, `pnpm facebook:draft promote` recorded the accepted and downloaded production hashes at **02:28:18.482 UTC**. The immutable promotion receipt has SHA-256 `ef657db0b59fa6623f29eb2a241f0badae013bdb8279eed27acbb2102b792c67`. This command records evidence locally; the dashboard action performed the actual assignment.

HEAD `089062589672fe824ec79e264766d7eb44d51c55` differs from the artifact's source only in Facebook documentation and evidence. No new upload or rebuild was required. No tests, gameplay, Firebase deployment, configuration change or provider-server change occurred during this verification.

## Acceptance and publication limits

The unchanged artifact retains its [Testing acceptance](facebook-testing-version-29-2026-11-29.json), [desktop host verification](facebook-web-host-version-29-2026-11-29.md), [desktop save verification](facebook-web-save-version-29-2026-11-29.md), and [Android-hosted WEB save/lifecycle verification](facebook-android-web-version-29-2026-11-29.md). These are earlier observations of the same artifact, not repeated post-promotion gameplay. The attached [IARC certificate](facebook-iarc-certificate-2026-11-29.json) is `11f7bd19-cdac-8b0b-8e10-3fcdc4fca437`.

A separate [post-promotion default-link check](facebook-production-default-launch-2026-11-29.md) subsequently resolved exact version 29 without a forced version query, restored **1,670 coins / BUTTON**, and completed normal Quit with no game frame remaining. One ordinary reload was used after Loading 100%; its necessity and the startup delay's cause remain unknown. This role-account routing check did not repeat gameplay or establish public access or clean first-load reliability.

**Production assignment is complete; public availability is not established by these receipts.** No app publication or review submission occurred as part of this promotion. The [readiness record](facebook-web-submission-readiness-2026-11-29.md) retains the unresolved Partner, Policy, Quality and advanced-public-access review state, along with the remaining operational and acceptance limits. The owner has now authorized release; prior test-only authorization language does not represent the current authorization.

## Current publication gates

The fresh Meta **Publish** page at **02:29:58.256 UTC** explicitly showed **Unpublished**, **Game is not visible**, and **Game is not set to live**. It said the unreviewed game could be played only by developers/testers and that its business was not approved to develop on Instant Games. **Data handling questions** also remained to be completed for permission access. The **Publish** control had `aria-disabled="true"`.

The private Publish receipt has SHA-256 `f2e6b10ebcea205db82d4f5d9286b89dd35a0cd69cb3b53a121447702db90ed0`; the sanitized JSON records those explicit states without account-security or signed-link data. These are actual provider gates, not missing owner release authorization. Authorized data-handling and release preparation continues using verified facts; no completed questionnaire, review submission or public publication is claimed.

The [data-handling inventory](facebook-data-handling-inventory-2026-11-29.md) records the subsequent draft preparation and unresolved app-specific processor/country scope. At **02:43:03.126 UTC**, the original Google Analytics/US/UK entry remained unchanged after cancelling Edit; Final Submit had not been clicked. The confirmed controller and authority-request declarations do not make that incomplete inventory ready for certification. Current saved reviewer instructions identify Production 29; the [readiness record](facebook-web-submission-readiness-2026-11-29.md) contains their readback and the separate business-edit limits.

The final fresh Publish readback at **02:47:19.629 UTC** retained **Unpublished**, developer/tester-only access, the business and data-handling prerequisites, and a disabled Publish control. Private receipt SHA-256: `7025d9e0b3425eff8d01f025bcc7735189565f5ae639e917d225526e49c223c7`.
