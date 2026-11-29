# Expo hosted connection fixes — 2026-11-29

Status: partial. The Auth Fast Refresh fix is installed, and the replacement standalone APK retains 365 coins and Classic 2/180. The server nonce-padding fix is deployed and temporary diagnostics are removed. A fresh hosted Retry now reaches the next attestation check and fails with `app-not-recognized`. Physical Fast Refresh and hosted account acceptance remain incomplete. The [post-fix receipt](android-expo-post-nonce-fix-2026-11-29.json) records the deployment, bounded server logs and device observations.

## Auth reload fix

Source commit: `8945878bc388d20895704c9bf272d06164bd0554` on `android-expo`.

Metro reported `auth/already-initialized` after a module refresh. The client factory reused Firebase's default app but called `initializeAuth` again with a fresh persistence constructor from `getReactNativePersistence`. The installed React Native Firebase SDK treats that constructor as different initialization options and rejects it.

The factory still initializes Auth with AsyncStorage on first use. It now catches only the structured `auth/already-initialized` code and retrieves the existing Auth with `getAuth(app)`. Other failures still propagate. This preserves the current user and original persistence instead of creating a new anonymous session.

Regression testing first reproduced the failure. The final focused run passed 29 tests across three suites, including an isolated test against the actual installed React Native Auth SDK, repeated client construction, shared current-user state, no extra anonymous sign-in and unrelated-error propagation. Native type checking passed. Independent review found no actionable issue.

Commands from the repository root, using Node 24.17.0:

```bash
NODE_ENV=test node platforms/native/android/node_modules/jest/bin/jest.js --config platforms/native/android/jest.config.js --runInBand --runTestsByPath platforms/native/android/src/__tests__/hosted.test.tsx platforms/native/android/src/__tests__/appCheck.test.ts platforms/native/android/src/__tests__/hostBindings.test.tsx
platforms/native/android/node_modules/.bin/tsc --noEmit -p platforms/native/android/tsconfig.json
NODE_ENV=production ./platforms/native/android/android/gradlew -p platforms/native/android/android assembleVerification -PreactNativeArchitectures=arm64-v8a
```

The verification build succeeded. Its APK SHA-256 is `2aef09abb056b414575a64227109f42bddb946e7b696b51e1d12cc4e94b15fbf`. Package `com.roobsworld.riddlequest`, version 1.0.0/code 1, arm64 ABI and signer SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` remain unchanged. Signature verification passed, and temporary probe markers are absent from the embedded JavaScript. The previous standalone APK was retained privately for rollback.

At 11:45:47–11:45:53 UTC, the normal authorized package-manager update (`adb install -r`) succeeded while the screen remained locked. The installed base APK was read back and exactly matched the new SHA-256. No unlock, app launch or UI input was attempted during installation, and app data was not cleared. See the [installation receipt](android-expo-auth-fix-installed-2026-11-29.json). After the phone became available, the new APK's offline menu was checked at 12:14:11 UTC: 365 coins and Classic 2/180 were preserved. Physical Fast Refresh has not yet been retested on the fixed client.

## Separate hosted attestation failure

The guarded device repro at 11:09:29–11:09:40 UTC exited 1 after one fresh Retry with “The account could not be confirmed. Try again.” The offline save remained at 365 coins and Classic 2/180. Earlier Metro output identified `exchangeAndroidAttestation-failed`.

Read-only comparison initially found no deployed-source drift in the relevant decoder, nonce exchange, metadata-auth and security modules. The original `nonce-mismatch` category covered either a missing nonce or unequal text and could not distinguish the cause.

A one-shot private loopback probe attempted to decode the phone's token using existing local credentials. Google returned 403/PERMISSION_DENIED, so it produced no nonce evidence. Existing credentials lack the Play Integrity scope and permission to impersonate the runtime identity. No credentials, IAM grants or scopes were changed. The temporary app hook and loopback listener were removed; no nonce/token/body was logged or retained.

The shared backend on `main` therefore received temporary diagnostics in commit `8e0a8dd6b`, deployed only to `exchangeAndroidAttestation` in both regions. Those diagnostics contained bounded type/count/boolean comparisons and did not participate in acceptance. Twelve server tests, the Functions build and independent security review passed. Both deployed functions were verified ACTIVE with all 28 custom environment values unchanged and zero warm instances. The `android-expo` app conversion remains separate from `main`.

An earlier cold launch behind the lock at 11:31:44–11:31:46 UTC produced no matching diagnostic logs in the bounded 11:31:40–11:34:15 UTC window. No credentials were entered or lock bypass attempted. Device foreground checks distinguish a sleeping display from a foreground change.

Once the phone was available, three comparisons in the 12:00:11–12:00:45 UTC window established the nonce defect: the server expected 43 unpadded Base64URL characters, Google returned 44 characters with one padding character, and strict canonical decoding produced equal bytes. Raw string comparison nevertheless rejected each request.

The fix in main commit `6cd0845dd` compares strictly decoded canonical Base64URL bytes. It accepts correct optional padding and rejects wrong nonce bytes, malformed padding, non-URL characters, noncanonical unused bits and invalid types. Nonce issuance, single-use consumption, expiry, package validation, Play recognition and device-integrity requirements remain in force. Regression testing reproduced the defect before the fix; all 12 focused server tests then passed, including the issued-nonce → Google decoder → exchange path and retained rejection gates. The canonical production build and independent security review passed.

Deployment from main source `1e4139967ec01381b42fd3aa4c5a1296cc8c7f98` updated only `exchangeAndroidAttestation` in `us-central1` and `europe-west1`. Verification at 12:14:02 UTC confirmed both functions ACTIVE on Node 22, exact reviewed source hashes, all 28 custom environment values preserved, zero minimum instances and unchanged secret bindings. Production enforcement remains enabled. Temporary diagnostic code, exports and log markers were removed; inspection found zero diagnostic marker files in both deployed artifacts. The reviewed server files were also synchronized to `android-expo` in commit `c891bbb1c`; no APK rebuild was needed for that server-only synchronization.

One fresh guarded Retry at 12:13:34–12:13:43 UTC still displayed “The account could not be confirmed. Try again.” The bounded server-log window contained `app-not-recognized` at 12:13:40 UTC, with no `nonce-mismatch` or temporary debug marker. This category means either `appRecognitionVerdict` differs from `PLAY_RECOGNIZED` or `appIntegrity.packageName` differs from the expected package. The raw Google verdict was not observed, so the failing predicate is not yet known. The rejected exchange did not mint an App Check token. Selecting Play offline then confirmed the preserved save at 12:14:11 UTC.

## Play Console publication gate

A read-only authenticated Chrome inspection around 12:17 UTC found the Grindhead Games developer profile and apps marked removed on 16 January 2026. Publishing was disabled pending identity, organisation name/address and phone verification; trader status also required action. Riddle Quest was not listed in this inspected account. Other accounts available in the selector were not inspected, so this finding does not establish their app inventory or status.

These account-level publication blocks are separate from the observed `app-not-recognized` rejection and do not establish which Google verdict predicate failed. No account changes, uploads, terms acceptance, payments or security bypass occurred during the inspection. No verification documents, private contact values or credentials are retained in this report.

## Remaining work

1. Establish which app-recognition or app-integrity package predicate fails and resolve it through the appropriate Play configuration or delivery path, retaining all production identity and integrity requirements.
2. Resolve the required verification and trader-status actions before publishing through the inspected Play developer account; confirm the intended account and app listing.
3. Complete hosted account acceptance after the attestation gate is resolved. Passing nonce validation does not establish Google account linking, purchases or full online readiness.
4. Retest Fast Refresh on the physical phone. Automated regression, type checks, the replacement APK installation and its post-update offline save check have completed.

The phone has the new standalone APK installed. The owned Metro server was stopped and both owned reverse mappings were removed during the earlier cleanup. The post-fix check removed its hierarchy XML and retained no screenshots or device/account identifiers. No purchases, currency spending, privacy changes or account linking occurred. The prior [offline acceptance report](android-expo-device-acceptance-2026-11-29.md) remains the broader gameplay evidence for the earlier APK; the new APK has installation, hosted Retry and offline-menu save checks, not a repeated full gameplay acceptance run.
