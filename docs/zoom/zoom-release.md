# Zoom development candidate

As of 4 December 2026, this is an isolated, source-integrated Zoom Apps SDK candidate, not a hosted, accepted, submitted or public Zoom app. Private General App `S6FgQuAgTPOubPGuWfYdcw` (Riddle Quest, user-managed) exists in Development/Draft. No home URL, redirect URI, scopes, products or features have been configured. The normal API terms were accepted; the separate Marketplace Developer Agreement remains outstanding. No client secrets are required by or included in this static candidate.

## Runtime contract

The target owns its entry point under `platforms/web/zoom`; it does not load another provider's application. It uses the canonical `SdkLocalFullGame` / `LocalFullGame` and bundled release content: Classic, Daily, local progression, earned coins and achievements in all 16 supported locales. Multiplayer, account linking, purchases, ads, external game services and analytics are absent. A local display name is not a Zoom account. The UI explains that progress is device-local.

The root lockfile pins the official `@zoom/appssdk` package to **0.16.43**. `zoomSdk.config` is the first SDK operation and must succeed before gameplay mounts. Requested capabilities are exactly:

| Capability | Consumer and fallback |
| --- | --- |
| `onAppVisibilityChange` | Pause when `visible` is false, if supported by the current client/context. |
| `onRunningContextChange` | Reconfigure supported APIs while pausing the game. This event does not support Guest Mode. |
| `onMyUserContextChange` | Reconfigure when the local role/context changes; no identity is read or stored. |
| `shareApp` | A player-triggered button calls `{action: "start", withSound: false}` and handles both rejection and a resolved `Failure` response. |

The configuration's `unsupportedApis` controls event subscriptions and sharing. Sharing is conservatively offered only in `inMeeting` / `inWebinar`; this is the candidate's policy, not a claim that Zoom documents only those contexts. No sharing, invitations or messages are sent automatically. The game does not request a meeting roster, meeting ID, user identity, microphone, camera, OAuth scopes, cloud storage, purchases or REST API access.

The DOM `visibilitychange`, `blur`, `focus`, `pagehide` and `pageshow` fallback remains active when native visibility is unsupported, including Guest Mode. Native visibility and DOM state combine; focus never overrides a known native-hidden state. A capability downgrade clears a stale native visibility latch. Startup resamples focus after config resolves. Reconfiguration failure remains paused and provides a reload action.

Pause blocks the existing authoritative game interaction gate and makes the game subtree inert, with a translated pause overlay. It mutes the game's audio through the existing platform override, without changing the meeting microphone or other Zoom media. Session services and authority remain stable across pause/resume. Native timing and audio behavior still need acceptance in the real Zoom client.

## Persistence and recovery

The save key is `riddle-quest:zoom:device-save-v1` in this app origin's `localStorage`. There is no Zoom cloud save API in use and no invented player ID. A Guest Mode visitor and an authorized visitor using the same app origin/device can see the same local game save. Changing device, browser profile or origin does not carry progress. Clearing site storage removes it. Multiple concurrent windows are not supported as a synchronized save system; acceptance must use one active game window.

Startup reads and validates the existing save before mounting the game. Storage denial, read failure or invalid/incompatible data shows the translated load-failure/retry surface and leaves saved bytes intact. Retry reloads the app; there is no automatic reset. Invalid data requires investigation or an explicitly authorized recovery decision. The shared local host also propagates read failures instead of constructing an empty replacement.

A failed write leaves the previous in-memory save and settled completion intact. A new settled win/loss and completion callback become visible only after persistence succeeds. Account deletion/reset likewise retains prior state until the fresh save is persisted. These are narrowly scoped corrections to the shared local host used by the candidate; its other target consumers are not rebuilt or released by this command.

## Build and sealed handoff

Run from the root of the **`deploy/zoom`** worktree:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build:zoom
pnpm release:zoom --dry-run
pnpm release:zoom
```

`build:zoom` checks platform/source boundaries, the release content, all locale data and TypeScript, then builds and audits the emitted artifact. It runs no unit tests or browser harnesses, in accordance with the owner's instruction. The audit verifies the emitted target dependency graph, the official SDK version, full-game consumer modules, source SDK call set, forbidden provider/analytics/ad markers, bundled 16-locale content, and exact file hashes. The official vendor SDK exposes more APIs internally; only the enumerated consumer calls are used. Static checks do not prove native behavior.

`release:zoom` requires a clean `deploy/zoom` commit, takes an exclusive packaging lock, rebuilds and audits, verifies the ZIP entry inventory and every extracted file hash, and seals a SHA-256-bound archive and manifest. It performs no upload, deployment, Marketplace submission or publication.

- Runtime: `platforms/web/zoom/build/dist/`
- Candidate: `platforms/web/zoom/build/build-zoom-app-review.zip`
- Manifest: `platforms/web/zoom/build/build-zoom-app-review.zip.manifest.json`
- Immutable receipt: `platforms/web/zoom/build/.zoom-release-receipts/artifact-<sha256>.{zip,json}`
- Private module/file evidence: `platforms/web/zoom/build/evidence/target-dependencies.json`

The manifest binds source commit, archive bytes, file hashes, SDK/version/capabilities, content digest and dependency evidence. Generated outputs and receipts stay untracked. A later source change requires a newly sealed candidate; a previous build receipt is not evidence for changed code.

## Remaining release gates

1. Privately host the exact sealed artifact on a dedicated HTTPS origin, preserving every relative asset. Configure the home URL, allowed domains and required app product/capabilities in the private app. Complete Zoom's current launch/install requirements; determine whether this General App configuration needs an OAuth callback or backend before claiming install readiness. No broad scopes should be added merely to make a form pass.
2. Verify actual HTTPS response headers and host security against Zoom's current requirements (HSTS, CSP, `X-Content-Type-Options`, Referrer Policy). Host redirects, response headers and native allowlists are outside a static ZIP and are not certified here.
3. In a real Zoom client, verify the exact hosted hash: authorized and Guest Mode launch; unsupported-capability behavior; Classic/Daily and localized layouts; save/reload, storage-denial and write-failure recovery; hide/show, focus, pop-out, meeting changes and role changes; muted audio and blocked keyboard/touch during pause; supported share success, denial and return. Include supported desktop and any intended mobile clients. There is no native Zoom evidence yet.
4. Complete support/privacy/terms pages and accurate listing assets, review the separate Marketplace agreement and monetization/UK eligibility, then satisfy Zoom's security, functional and Marketplace review requirements. This candidate requests no payment features and proves no monetization eligibility.
5. Only after acceptance, submit the reviewed app and record submission separately from approval and public listing. Do not describe the Development/Draft app or a candidate archive as publicly released.

## Primary references

Verified against the installed package's `dist/sdk.d.ts` and official SDK reference on 4 December 2026:

- [Zoom Apps SDK reference](https://appssdk.zoom.us/classes/ZoomSdk.ZoomSdk.html): config, capability negotiation, native methods, event removal and sharing.
- [Visibility event payload](https://appssdk.zoom.us/types/ZoomSdkTypes.OnAppVisibilityChangeEvent.html): `visible` and `timestamp`.
- [Running-context event](https://appssdk.zoom.us/types/ZoomSdkTypes.OnRunningContextChangeEvent.html) and [user-context event](https://appssdk.zoom.us/types/ZoomSdkTypes.OnMyUserContextChangeEvent.html).
- [Zoom app security guidance](https://developers.zoom.us/docs/build-flow/security/owasp/): host security remains an acceptance gate.
