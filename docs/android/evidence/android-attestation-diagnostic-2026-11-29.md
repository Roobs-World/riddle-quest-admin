# Android attestation diagnostic — 2026-11-29

Status: temporary diagnostics deployed; one fresh unlocked-device attempt and cleanup remain pending. This is not an attestation fix or hosted acceptance.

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

## Current blocker and cleanup

The connected phone went to sleep and then required its normal secure unlock. A cold launch behind the lock at 11:31:44–11:31:46 UTC produced no matching diagnostic or rejection logs in the bounded 11:31:40–11:34:15 UTC read. The owner has been asked to unlock the phone; no credential entry or lock bypass was attempted.

After the next guarded phone connection attempt, read only the bounded comparison fields, establish the cause and add its regression test before changing acceptance. Remove the temporary diagnostic helper/log/test-only diagnostic cases and redeploy the targeted endpoint. Do not leave the `[DEBUG-rq-attestation]` instrumentation as the final implementation or report the account issue fixed without rerunning the original device repro.

The separate Expo Auth Fast Refresh fix belongs to `android-expo` commit `8945878bc388d20895704c9bf272d06164bd0554`. It does not alter this backend or resolve the attestation rejection. Expo app conversion has not been reintroduced to `main`.
