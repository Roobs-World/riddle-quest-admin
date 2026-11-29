# Platform source ownership

The owner-requested `reddit` checkout is an explicit branch exception, based on `web` at `c3b74fa3773e635d664b7bed72065585cf9eafd5`. Commit completed Reddit units to `origin/reddit`. Facebook and Jest gaming-platform clients and release integrations are removed here; their Firebase backend, provider server modules, configuration and server-imported contracts remain unchanged. Other development and monitoring repairs retain the `main` policy and its checks. A platform's folder identifies its code owner so shared-controller changes and their web/native callers remain in one reviewable source revision.

## Target roots

| Target | Canonical source | Boundary |
| --- | --- | --- |
| Android / Google Play | `platforms/native/android` | Bare React Native app, native views, device bridges and Android-only server integration |
| Reddit | `platforms/web/reddit` | Browser adapter, Devvit package and trusted same-origin gateway; Firebase integration in `server` |
| YouTube | `platforms/web/youtube` | Self-contained Playable entry, YouTube save/lifecycle SDK and release packaging |
| Netflix | `platforms/web/netflix` | Self-contained candidate entry; approved partner capabilities remain absent |
| Yahoo | `platforms/web/yahoo` | Local game and optional hosted push client; no partner SDK, identity or commerce |
| GameSnacks | `platforms/web/gamesnacks` | Self-contained target entry and GameSnacks adapter |
| 42 Neutral Handoff destinations | `platforms/web/<target>/release.json` | Destination-specific release metadata, with shared game implementation |

Each of the 47 active web destinations owns its release definition in `release.json`. `scripts/release/release-targets.json` lists destinations with Reddit first; `release-registry.mjs` loads the definitions. Neutral Handoff destinations do not gain invented SDK adapters or copies of the game. Jest unit-test tooling is independent of the removed Jest gaming platform and remains available.

Platform-only source, tests, HTML, SDK code, views, native bridges, provider server integration and release scripts belong beneath the corresponding root. Browser source uses `src`. Firebase-side provider code uses `server`. Reddit's Devvit `src/server` is a separate trusted runtime from its Firebase-side `server` directory.

Common source lives in feature folders such as `src/gameplay`, `src/races`, `src/accounts`, `src/commerce`, `src/progression`, and `src/content`. Each feature groups its components, rules, controllers, and runtime adapters. Shared application composition lives in `src/app`; cross-feature capability contracts and Firebase adapters live in `src/platform`. Common browser build tools remain in `scripts/web/`, and translations stay in `src/locales/`.

These are ordinary source folders governed by root configuration and dependencies. Reddit's Devvit package and the native Android workspace retain their platform package configuration. Callers import canonical implementations directly. Cross-feature aggregate entry points and files that merely re-exported another implementation have been removed. See the [feature source analysis and rationale](shared-source-layout.md).

Provider-only controllers and contracts follow the provider even when both its client and server use them. Reddit's catalog lives in `platforms/web/reddit/src/shared`. Android's account, Google identity, billing, notification, referral, and entry controllers live in its native source tree. Shared authoritative gameplay and Firebase infrastructure remain in `firebase-functions/src`, grouped by [server responsibility](functions-source-layout.md). Decide ownership by behavior and callers rather than an old provider-prefixed filename.

The removed clients retain three source contracts because the protected Firebase build imports and stages them: `platforms/web/facebook/src/commerce/facebookCatalog.ts`, `platforms/web/jest/src/referrals/referralCampaigns.ts`, and `platforms/web/jest/src/notifications/managerProtocol.ts`. Preserve these files byte-for-byte and retain the provider `server` trees. These exceptions do not retain executable clients or SDK adapters. Ignored build archives and private receipts remain in place; historical documentation remains evidence of the original releases.

The existing notification manager owns notification content, scheduling and sending. Game clients register verified accounts, device routing and consent through their target adapters; they do not handle push payloads or notification rewards. This project has no monitoring or admin website. See the [notification guide](../notifications/README.md).

## Build and archive contracts

Root `pnpm build` and `pnpm build:web` select Reddit without preparing or building Firebase. Retained `pnpm build:<target>` and `pnpm release:<target>` commands keep their provider-specific behavior. Vite selects one provider HTML root and one SDK integration at compile time. Each successful build audits resolved source ownership and runtime packages before accepting the artifact. Web artifacts exclude native modules and foreign provider SDKs; the Reddit browser artifact also excludes the Firebase browser SDK. Every web game's generated files belong under `platforms/web/<target>/build/`. Runtime files use `build/dist/`; ZIPs, manifests and private release receipts are siblings outside that runtime folder so rebuilding cannot delete or package release history. Reddit's final Devvit package uses `build/devvit/{client,server}`. Platform build-plugin source belongs in `tooling/`, outside generated output.

The shared release registry defines these paths for the five browser targets and every neutral handoff destination. The neutral source ZIP is prepared in Netflix's build folder, then copied into each destination's own build folder. Android already writes APKs and AABs into its Gradle project's `android/app/build/outputs/`. Backend outputs have a separate project contract.

For a checkout with older root build files, run `pnpm migrate:game-builds` to inspect the relocation plan and `pnpm migrate:game-builds --apply` to move them. The Linux migration uses GNU `mv` without copying or replacing existing files, refuses destination conflicts or unresolved release attempts, and preserves archive and receipt contents. Re-run the target preflight before a future upload to regenerate its singleton gate with the new path and current source revision. Historical receipts are not rewritten. Existing test reports are evidence rather than game build artifacts and retain their recorded locations.

Android remains one native workspace. Its Gradle project, signing configuration and device helpers move together; shared imports resolve directly to root `src/` folders. Machine-local configuration and upload keys remain ignored and private. Changes to native directory depth require updating Metro, TypeScript, test aliases and device/emulator repository-root calculations together.

Firebase still deploys only `firebase-functions`, with Node 22, its existing regions, and zero reserved warm instances. Every Functions build recreates the ignored `.build-source` tree inside that directory, clears old compiled output, and audits the resulting archive. The Firebase predeploy hook runs that same build command.

Preparation copies canonical shared source and provider server dependencies into repository-shaped paths within `.build-source`. An archive-local CommonJS boundary preserves server emission without rebuilding or vendoring a shared package. TypeScript follows imports from the authoritative server entries and creates the archive-local `lib` tree. Staging a browser source file does not include it in the compiled deployment graph. The Functions entry is `lib/firebase-functions/src/index.js`. Generated source copies and compiled output are build artifacts. Maintenance scripts, source discovery, export and capacity audits, and cycle checks follow those same canonical roots.

`pnpm release:reddit` prepares an immutable local handoff according to the [Reddit release runbook](../../reddit/reddit-games-operations.md). Uploads, publication and review submission require an explicit user request. Observe the requested remote processing and activation state before reporting a deployment complete. The removed Facebook and Jest release commands are unavailable in this checkout; their historical release evidence is retained.

## Directory size

Project-owned directories contain at most 20 direct non-test files. Tests are exempt and remain in their existing locations. Installed dependencies and generated or ignored build outputs are excluded. Split production files by responsibility and move callers with the canonical source. See the [Functions source layout](functions-source-layout.md) for the backend application of this rule.

## Verification and history

Run tests and browser harnesses only when explicitly requested. Build the artifacts needed for a change or upload, and use the static platform-layout and dependency guards to check source placement. GitHub Actions remains manual-only behind its runner-usage confirmation gate; ordinary commits and pushes do not authorize hosted runs.

Active operational documents use current paths. Dated evidence, research and historical ADRs retain the paths and revisions that were actually observed. For those older records, `packages/core`, `packages/solo`, `packages/hosted`, and `packages/web-game` describe the former shared workspaces. Earlier records use `packages/portal` for the web client, `packages/android` for the native root, and `packages/reddit-app` for the Devvit root. The intermediate `src/core`, `src/solo`, `src/hosted`, and `src/web` folders also appear in older records. Use the feature layout to find current owners rather than rewriting historical results.

The Sentry background worker remains in `tooling/sentry-worker`, with its existing repair scope and authority on `main`. This Reddit branch does not expand that scope. Signed main-base checks, deployed-version verification, exact-head merge checks and deployment authority remain required. See [the worker runbook](../../sentry-worker/README.md).
