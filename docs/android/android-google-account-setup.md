# Android Google account setup

Google linking is optional for online play and required before new paid checkouts or rewarded referrals. The Account screen links Google to the current Firebase account with `linkWithCredential`. The Firebase uid stays unchanged, preserving server progress and Google Play's account binding. A fresh installation can open that same account after Google sign-in. A conflicting existing account requires a separate informed choice; progress and purchases are never merged automatically.

## Owner configuration

1. Google and Anonymous are enabled in Firebase Authentication for `riddle-quest-ec2b2`. Google was enabled on 29 November 2026 after the owner's explicit confirmation, and the saved provider table was checked.
2. The Android package `com.roobsworld.riddlequest` and local debug SHA-1/SHA-256 are registered. Register each production signing certificate, including Google Play App Signing for Play installs. Debug certificates authorize only local builds.
3. Configure the OAuth consent screen and Android OAuth client for that package/certificate. Obtain the **Web application OAuth client ID** belonging to the same Firebase project.
4. The default public configuration contains `329028367192-9h6rpshm20rmplticuerall7lecqfdgl.apps.googleusercontent.com`, recovered from this project's authenticated Android SDK configuration (`client_type: 3`) after Google sign-in was enabled on 29 November 2026. Enabling the provider created this client; the earlier preparation bundle used the project's pre-existing Web client and must be rebuilt. A local `hosted.config.json` can override the example configuration. This is an audience identifier, not a client secret. Never put an OAuth client secret in the app or substitute credentials from a different project.
5. Verify linking and restoration on a device with Google Play services and a Google Account. Without this configuration the Account screen explains that Google sign-in is unavailable.

The upload key prepared on 29 November has certificate SHA-256 `bd067b6d7a87c1d9e2371d0d96f9267f8753ab69a42b794529b07c5856d42ffd` and SHA-1 `8b31169615a7b45dad69c3ceb82451b2fdcd0146`. Both fingerprints are registered and were read back from Firebase. The Android OAuth client `329028367192-e4n8o85pcmve1c82g492i8s8ndcaa0f7.apps.googleusercontent.com` was verified in Google Cloud with this package and upload SHA-1. Google Play App Signing uses its own app-signing certificate; register that exact certificate after Play provides it. Upload-key preparation and public client configuration do not prove that Google linking or Play Integrity works.

Firebase reported an identical-existing-OAuth-client warning while enabling the provider. The new upload-certificate client exists, but the retrieved SDK configuration has no Android OAuth entry for the existing debug certificate. Local debug Google linking remains unverified; do not delete another project's credentials or change the owner's installed signing key to work around this warning.

The native bridge uses Credential Manager 1.6.0 and Google ID 1.2.0. Google ID 1.2.1 requires Kotlin metadata newer than this React Native project's compiler; its release notes describe metrics changes only. Native selection checks its generated nonce, and Firebase verifies the Google token before accepting identity. Sign-out clears Credential Manager's provider session.

## Verification

`FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 node platforms/native/android/scripts/verify-google-identity-emulator.mjs` uses actual Firebase Auth HTTP operations and the shared controller. It proves uid-preserving linking, signed Google subject claims, unchanged purchase-account binding, conflict retention and explicitly consented account recovery. It never contacts production or validates a real Google chooser. Evidence is recorded under `artifacts/android-google-identity/` without tokens.

Official references: [Android implementation](https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation), [Credential Manager releases](https://developer.android.com/jetpack/androidx/releases/credentials), [Google ID releases](https://developers.google.com/identity/android-credential-manager/releases), [Firebase account linking](https://firebase.google.com/docs/auth/web/account-linking), [Firebase Android setup](https://firebase.google.com/docs/auth/android/google-signin).
