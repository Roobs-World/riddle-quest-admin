# Playgama startup and launch URL compliance

Observed 30 November 2026. Dedicated branch: `deploy/playgama`.

The clean-source candidate at `96f39f44949e2a9c1c20b5aa9ddd7292250562c0` removes the earlier launch-origin and top-level-frame restrictions. It also replaces the dynamically injected asynchronous SDK loader with the first normal script in the HTML head. The bootstrap waits for native Bridge initialization before importing React, the game, CSS or riddle content. Bootstrap errors reuse the existing translated failure and retry text without starting the game.

These changes follow [technical requirement 1.2.7](https://wiki.playgama.com/playgama/game-requirements/technical-requirements) and [mandatory SDK startup step 2](https://wiki.playgama.com/playgama/bridge-sdk/api#required-steps), checked on this date. Native channel, minimum SDK version, required methods and identity/storage checks remain active. The portal project ID is internal package-receipt metadata; it is not passed as an invented SDK option or used to restrict runtime startup.

## Build evidence

`pnpm build:playgama` completed successfully from the clean source above:

- Platform layout: 9 web apps, 49 release owners and Android.
- Source boundaries: 470 files and 1,921 module references.
- Release content: 180 riddles in each of 16 locales; locale keys/placeholders passed.
- Production TypeScript and Vite build: 105 modules transformed.
- Runtime artifact: 29 files, 2,004,272 bytes.
- First-script and preload audit passed. The only initial module graph is SDK/config/bootstrap code and the bundler helpers; game modules and styles wait for initialization. Module preloads are allowed only for this audited bootstrap graph.
- Foreign SDK, native/server code, direct network/analytics/ad tags, credentials, URL/frame launch restrictions and changed artifact bytes remain rejected by the audits.
- Release-wrapper dry run passed. Config validation and the real packager both rejected the missing portal project ID before creating an upload-ready ZIP.

| Evidence | SHA-256 |
| --- | --- |
| `index.html` | `ec7fcd4c483aad2111a20ac995ef8ded6f92e456d5c07e8d975d78e6075507d2` |
| Dependency evidence | `8305cbf27f87a3b153b6747b2cc270b098e27783914f14596728326b1878baa9` |
| Sorted audited file inventory JSON | `2ef2ff92d2aa3fc26ed6ff3883e42ff963e5f85b56dcf89d8a2228ecf7d15a84` |
| Release content | `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020` |

Generated runtime and dependency inventory remain under `platforms/web/playgama/build/`. The local build log is `/tmp/riddle-quest-playgama-compliance-build.log`. No tests or browser harnesses were run.

## Remaining provider steps

The source configuration still has `projectId: null` and `channel: "playgama"`. Create or identify the actual developer project, commit its ID, package from that clean revision, then upload and observe the exact archive in the provider. Native lifecycle/storage/identity/ad acceptance, device acceptance, distribution choices, moderation and public availability remain unverified. No account operation, upload, review submission or publication occurred in this task.
