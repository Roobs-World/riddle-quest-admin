# Yandex source integration — 4 December 2026

This is the first **partial source unit**, based on `fd2aa65031a603f774feb48126b1be97f53cc2bf`. It does not provide a deployable Yandex game, verified account, native ZIP or hosted acceptance. The requested destination remains the full Riddle Quest experience, including accounts, shop and online multiplayer where supported. It is not replaced by a Classic/Daily-only or neutral release.

## Implemented source and consumers

| Module | Actual source behavior | Boundary |
| --- | --- | --- |
| `src/yandexSdk.ts` | Loads the Console-relative `/sdk.js`, calls `YaGames.init({signed:true})`, checks the actual configured app ID, bounds startup and signed-assertion transport shape. | No assigned ID, signature verification or browser-claimed authentication is invented. SDK initialization is one lifetime per document. |
| `src/YandexRuntime.ts` | Independent startup, native pause, document visibility and authorization gates; immediate input capture/inert gating and shared audio mute; account-selection/page-exit retirement. | `LoadingAPI.ready()` follows the real full UI's `onPlayable` and cleared pauses. Gameplay start/stop follow its single-player activity callback. There is no bootstrap/menu readiness shortcut. |
| `src/YandexPlayerStorage.ts` | Loads and validates owned preference/checkpoint keys before writes, serializes writes using `setData(...,true)`, caps owned payloads at180,000 UTF-8 bytes and preserves failed-flush state. | Only preferences and resumable draft cache. Profile, coins, XP, achievements, progression and grants remain authoritative on Firebase; no Yandex stats economy is created. Old-owner operations cannot acknowledge after retirement. |
| `src/yandexAuthority.ts` | Explicit connector and verified app/player/UID/generation boundary. Default app ID and connector are null. | The connector is an application contract, not a fabricated provider API or an implemented server exchange. |
| `src/connectYandexGame.ts` | Composes canonical `createHostedPlaySession`, preference/checkpoint recovery and native user-initiated authorization. It verifies connector ownership and pins emitted Firebase auth UID/creation generation. | Native player IDs are presentation hints until the server verifies the assertion. Provider generation and Firebase creation time are distinct. Account changes require a fresh initialization; identities and caches are not merged. |
| `src/YandexGameEntry.tsx` | Uses the existing `PlayHostApp`, shared loader, recovery and save-retry UI. Input, audio, writes and callbacks obey the current runtime lifetime. | No production HTML/main entry binds this component yet. Missing authority fails closed before SDK initialization. No local/fake game fallback exists. |

Startup aborts and timeouts independently remove runtime listeners and release resources even if a native promise never settles. An authority binding arriving afterward is revoked and disposed. No retry reuses an ambiguous SDK initialization. Native account-dialog events permanently retire the admitted owner; explicit reload re-fetches the player before another authority session can be established.

The full UI's shop and race implementations are preserved in shared source. This first unit deliberately does not admit purchases, races or account deletion. An optional connector cannot turn them on. The current shared gameplay-activity callback covers single-player play but reports race views inactive, so real race activity wiring must precede Yandex multiplayer admission.

## Remaining binding work

1. Obtain the actual Console app ID and sanitized genuine signed-player assertion evidence, with the assigned secret provisioned server-side. The official player guide does not specify decoded identity fields, signed authorization state, freshness claims or audience binding. Do not infer them from purchase examples.
2. Implement a verified identity exchange with account generation/revocation and custom App Check; all existing game callables require App Check. Use a target-owned named Firebase app and in-memory Auth. Bind the shared `createFirebaseHostServices` dependency interface, rather than its default browser singleton.
3. Add Yandex provider scopes consistently across server live/recorded race admission, matching, offers, calibration, locale policy and private challenges. Inject target-owned live transport rather than importing the default browser Firebase account. Connect actual race activity to Yandex markup.
4. Integrate native catalog and signed purchase/recovery envelopes only after activation and real proof contracts are verified. Server-issued checkout intent, account/SKU binding and durable idempotent grants must precede `consumePurchase`. This unit exposes no checkout or ads.
5. Implement authoritative Yandex account-deletion/generation handling; generic backend deletion would not remove a future provider binding. Deletion remains unavailable in this component.
6. Add the native HTML/build boundary and exact artifact audit only after those bindings are concrete. Then obtain owner-authorized hosted/device validation, Console moderation and verified publication.

## Verification and export behavior

Target TypeScript and the existing platform-layout audit passed. Independent source review checked SDK contracts, readiness, account ownership, pause gates, resource retirement and the source/export boundary; findings were corrected. No game tests, browser harnesses, SDK execution, backend deployment, upload, moderation or CI run occurred.

The public `release:yandex` command now invokes a target-owned blocking preflight. `delivery: source-gated` also removes Yandex from the direct neutral packager's accepted targets. Both command paths were observed to exit1 before building or packaging. No native build or ZIP/hash is claimed; historical neutral archives remain historical evidence only.

See the adjacent [source-unit receipt](evidence/source-integration-2026-12-04.json) for the committed source and exact file hashes.

## Official sources rechecked

- [SDK connection](https://yandex.com/dev/games/doc/en/sdk/sdk-about): Console-relative loader and signed initialization.
- [Game loading and activity](https://yandex.com/dev/games/doc/en/sdk/sdk-game-events): real interactive readiness and activity transitions.
- [Events](https://yandex.com/dev/games/doc/en/sdk/sdk-events): pause/resume and re-fetch/restart after account selection.
- [Player data](https://yandex.com/dev/games/doc/en/sdk/sdk-player): signed player transport, immediate durable save, limits and authorization.
- [Environment](https://yandex.com/dev/games/doc/en/sdk/sdk-environment): app ID and interface language.
- [Purchases](https://yandex.com/dev/games/doc/en/sdk/sdk-purchases) and [Console activation](https://yandex.com/dev/games/doc/en/console/purchases): signed envelopes, consumption and remaining activation requirements.
