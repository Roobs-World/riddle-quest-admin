# Android attestation diagnostic — 2026-11-29

Status: nonce-format fix deployed and temporary diagnostics removed. The fresh phone attempt now fails the separate Play app-recognition gate; hosted acceptance remains incomplete. See the [final deployment and device evidence](android-attestation-canonical-fix-2026-11-29.json).

The owner requested fixes for the native game's remaining account-confirmation failure. A guarded phone repro at 11:09:29–11:09:40 UTC failed after one fresh Retry. Existing client output identified `exchangeAndroidAttestation-failed`; existing server rejection records cannot distinguish a missing decoded nonce from unequal text.

Read-only comparison found the deployed attestation, decoder, metadata-auth and security modules byte-identical to local TypeScript emission. The two exchange regions matched each other and the relevant source on `main` and `android-expo`. A private one-shot local decode probe returned 403/PERMISSION_DENIED and supplied no nonce evidence. Existing credentials lack the Play Integrity scope and runtime impersonation permission. No IAM grants, credential scopes or production security settings were changed.

## Deployed scope

- Source: `8e0a8dd6b7b5138687f9e711b71d238b629bd02d`, clean `main`, pushed before deployment.
- Function: only `exchangeAndroidAttestation`, in `us-central1` and `europe-west1`.
- Diagnostic marker: `[DEBUG-rq-attestation] Nonce comparison`.
- Logged data: fixed type/presence categories, bounded lengths/padding counts and exact/canonical-byte comparison booleans. No nonce values, hashes, tokens, identities or credentials.
- Behaviour: original exact nonce acceptance, rejection categories, single use, expiry, app recognition, device integrity and minting requirements remain unchanged.
- Verification: regression red captured, then 12 focused server tests passed on Node 22.23.2. Functions build, module/artifact/capacity audits and independent security review passed.

The Firebase CLI completed the targeted deployment with exit 0. Direct reads confirmed both functions ACTIVE, updated at 11:29:21 UTC and 11:29:26 UTC, with zero warm instances. All 28 custom environment variables match the predeployment values. The canonical local environment differed in `FACEBOOK_DISABLED_FEATURES` and `NOTIFICATION_GAME_URLS`; staging preserved the live values of both, avoiding unrelated configuration changes. The staged environment is ignored and private. See the [sanitized deployment verification](android-attestation-diagnostic-2026-11-29.json).

## Investigation and completed cleanup

The connected phone went to sleep and then required its normal secure unlock. A cold launch behind the lock at 11:31:44–11:31:46 UTC produced no matching diagnostic or rejection logs in the bounded 11:31:40–11:34:15 UTC read. The owner has been asked to unlock the phone; no credential entry or lock bypass was attempted.

After normal unlock, three comparisons from the 12:00:11–12:00:45 UTC phone window showed an issued nonce of 43 unpadded characters and a returned nonce of 44 characters with one padding character. Raw strings differed but strictly decoded canonical bytes matched. No nonce or token contents were logged.

Commit `6cd0845dd` accepts equivalent canonical Base64URL nonce bytes, including correct optional padding. It rejects malformed encodings, noncanonical trailing bits and different bytes. Single use, expiry, package, timestamp, Play-recognition and device checks remain unchanged. The regression first failed; 12 focused server tests and the canonical production build passed, and independent review found no blockers. A separate direct all-server test-configuration type check failed on existing fixture/module-resolution issues; it is not reported as passing.

The targeted deployment from clean, pushed `main` commit `1e4139967ec01381b42fd3aa4c5a1296cc8c7f98` completed at 12:12:59 UTC. Both regions were verified ACTIVE on Node 22 with matching reviewed source hashes, all 28 environment values preserved and zero warm instances. Neither deployed archive contains the temporary diagnostic marker. The diagnostic helper, log and diagnostic-only tests were removed.

## Remaining release gate

One guarded fresh Retry at 12:13:34–12:13:43 UTC still displayed the account-confirmation error. Its server record now reports `app-not-recognized`, with no nonce mismatch. This gate combines the Play-recognition verdict and app-integrity package check; the bounded evidence does not identify which operand failed. Token minting was not reached. Returning through Play offline verified 365 coins and Classic 2/180 at 12:14:11 UTC on the updated standalone APK.

An authenticated, read-only Play Console check on 29 November found the Grindhead Games account's publishing disabled after its developer profile/apps were removed on 16 January 2026. Identity, organisation name/address, phone verification and trader-status actions remain. This account's visible app list did not include Riddle Quest; another account in the selector was not inspected. This is a separate observed publishing blocker, not proof of the exact app-integrity verdict operand. No account settings, verification submissions, uploads, terms or payments were changed.

The separate Expo Auth Fast Refresh fix belongs to `android-expo` commit `8945878bc388d20895704c9bf272d06164bd0554`; its 29 focused tests and native type check passed. The shared nonce fix is synced to that branch in `c891bbb1c`. Physical Fast Refresh verification remains separate from the completed standalone save check. Expo conversion has not been reintroduced to `main`.
