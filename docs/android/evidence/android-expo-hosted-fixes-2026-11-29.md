# Expo hosted connection fixes — 2026-11-29

Status: partial. The Firebase Auth Fast Refresh defect is fixed and a replacement standalone APK is built. Physical refresh verification, installation of that APK and diagnosis of the separate attestation rejection await the owner's normal device unlock.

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

The verification build succeeded. Its APK SHA-256 is `2aef09abb056b414575a64227109f42bddb946e7b696b51e1d12cc4e94b15fbf`. Package `com.roobsworld.riddlequest`, version 1.0.0/code 1, arm64 ABI and signer SHA-256 `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` remain unchanged. Signature verification passed. This APK has **not yet been installed or physically accepted**. The previous standalone APK was retained privately for rollback.

## Separate hosted attestation failure

The guarded device repro at 11:09:29–11:09:40 UTC exited 1 after one fresh Retry with “The account could not be confirmed. Try again.” The offline save remained at 365 coins and Classic 2/180. Earlier Metro output identified `exchangeAndroidAttestation-failed`.

Read-only comparison found no deployed-source drift in the relevant decoder, nonce exchange, metadata-auth and security modules. Existing logs use one `nonce-mismatch` category for either a missing nonce or unequal text; they do not prove an encoding defect or a Play recognition failure.

A one-shot private loopback probe attempted to decode the phone's token using existing local credentials. Google returned 403/PERMISSION_DENIED, so it produced no nonce evidence. Existing credentials lack the Play Integrity scope and permission to impersonate the runtime identity. No credentials, IAM grants or scopes were changed. The temporary app hook and loopback listener were removed; no nonce/token/body was logged or retained.

The shared backend on `main` therefore received temporary diagnostics in commit `8e0a8dd6b`, deployed only to `exchangeAndroidAttestation` in both regions. Diagnostics contain bounded type/count/boolean comparisons and do not participate in acceptance. Twelve server tests passed, the Functions build and independent security review passed, and both deployed functions were verified ACTIVE with all 28 custom environment values unchanged and zero warm instances. The `android-expo` app conversion remains separate from `main`.

The phone subsequently slept and required its normal secure unlock. A cold launch behind the lock at 11:31:44–11:31:46 UTC produced no matching diagnostic logs in the bounded 11:31:40–11:34:15 UTC window. No credentials were entered or lock bypass attempted. ADB foreground checks now distinguish a sleeping display from a foreground change.

## Remaining work

1. After the owner unlocks the phone, run one fresh guarded connection attempt and inspect only the bounded nonce diagnostics.
2. Fix the cause established by that evidence and add its regression test; retain all production identity, nonce, app-recognition and device-integrity requirements.
3. Remove the temporary `[DEBUG-rq-attestation]` server instrumentation and redeploy the targeted endpoint. It is still deployed while this investigation awaits the device.
4. Verify Fast Refresh on the phone, install the new standalone APK with a compatible non-clearing update, confirm the installed hash and preserve the existing offline save.

The phone currently has the development APK installed. The owned Metro server and port 8088 reverse mapping remain available for the pending test. The temporary port 8089 mapping was removed. No purchases, currency spending, privacy changes or account linking occurred. The prior [offline acceptance report](android-expo-device-acceptance-2026-11-29.md) remains evidence for the earlier APK, not for this new one.
