# Platform source ownership

The owner's 30 November 2026 deployment instruction supersedes the earlier
main-only policy: maintain a dedicated deployment branch for each destination.
The branch registry is [deployment-branches.json](../releases/deployment-branches.json).
Preserve the existing Reddit, Facebook, itch.io and Kongregate release branches;
other destinations use `deploy/<target>`. Confirm the assigned branch before
editing, building or releasing, then commit and push completed units there.
`release-progress` owns the cross-platform tracker and branch registry.

A platform's folder identifies its code owner within each branch. Shared game
controllers remain in their canonical feature folders; review shared changes
and their consumers together. Reconcile shared changes deliberately across
deployment branches instead of merging unrelated provider releases wholesale.
A branch alone establishes neither SDK integration nor publication.

## Target roots

| Target | Canonical source | Boundary |
| --- | --- | --- |
| Android / Google Play | `platforms/native/android` | Bare React Native app, native views, device bridges and Android-only server integration |
| Jest | `platforms/web/jest` | English-only HTML5 entry, Jest SDK adapter, identity/commerce integration and release scripts |
| Facebook | `platforms/web/facebook` | FBInstant entry, SDK adapter, Facebook-only ads, provider authority and release scripts |
| Reddit | `platforms/web/reddit` | Browser adapter, Devvit package and trusted same-origin gateway; Firebase integration in `server` |
| YouTube | `platforms/web/youtube` | Self-contained Playable entry, YouTube save/lifecycle SDK and release packaging |
| Netflix | `platforms/web/netflix` | Self-contained candidate entry; approved partner capabilities remain absent |
| Yahoo | `platforms/web/yahoo` | Local game and optional hosted push client; no partner SDK, identity or commerce |
| GameSnacks | `platforms/web/gamesnacks` | Self-contained target entry and GameSnacks adapter |
| Kongregate | `platforms/web/kongregate` | Native identity/login and statistics SDK, account-scoped local saves and dedicated upload package |
| Additional release destinations | `platforms/web/<target>` | Target-specific SDK/runtime, hosted-link contract or provider-review metadata, according to the actual destination requirements |

Each registered web destination owns its release definition in `release.json`.
`scripts/release/release-targets.json` is the ordered list loaded by
`release-registry.mjs`; the cross-platform tracker additionally records Android,
Poki, Discord and standalone web. A neutral handoff is only a provider-review
artifact. Replace it with a real destination runtime and API consumers where
required, or document the current official no-SDK hosted-link contract. Reuse
the canonical shared game rather than creating a separate copy of its rules.

Platform-only source, tests, HTML, SDK code, views, native bridges, provider server integration and release scripts belong beneath the corresponding root. Browser source uses `src`. Firebase-side provider code uses `server`. Reddit's Devvit `src/server` is a separate trusted runtime from its Firebase-side `server` directory.

Common source lives in feature folders such as `src/gameplay`, `src/races`, `src/accounts`, `src/commerce`, `src/progression`, and `src/content`. Each feature groups its components, rules, controllers, and runtime adapters. Shared application composition lives in `src/app`; cross-feature capability contracts and Firebase adapters live in `src/platform`. Common browser build tools remain in `scripts/web/`, and translations stay in `src/locales/`.

These are ordinary folders governed by root `package.json`, `tsconfig.json`, `vite.config.ts`, and `jest.config.cjs`. They have no separate package configuration or generated package builds. Callers import canonical implementations directly. Cross-feature aggregate entry points and files that merely re-exported another implementation have been removed. See the [feature source analysis and rationale](shared-source-layout.md).

Provider-only controllers and contracts follow the provider even when both its client and server use them. Facebook's catalog lives in `platforms/web/facebook/src/commerce`; Reddit's catalog lives in `platforms/web/reddit/src/shared`. Jest's referral campaigns live under its `src/referrals`. Android's account, Google identity, billing, notification, referral, and entry controllers live in its native source tree. Shared authoritative gameplay and Firebase infrastructure remain in `firebase-functions/src`, grouped by [server responsibility](functions-source-layout.md). Decide ownership by behavior and callers rather than an old provider-prefixed filename.

The notification management website is a separate top-level workspace at `notification-manager/`. Vercel hosts its React frontend and API routes. Supabase owns its Postgres database, operator authentication and notification image storage. Its server code is outside the game and Firebase deployment graphs. See the [notification service guide](../notifications/service.md).

## Build and archive contracts

Root `pnpm build:<target>` and `pnpm release:<target>` commands retain their provider-specific behavior. Vite selects one provider HTML root and one SDK integration at compile time. Each successful build audits resolved source ownership and runtime packages before accepting the artifact. Web artifacts exclude native modules and foreign provider SDKs. Every web game's generated files belong under `platforms/web/<target>/build/`. Runtime files use `build/dist/`; ZIPs, manifests and private release receipts are siblings outside that runtime folder so rebuilding cannot delete or package release history. Reddit's final Devvit package uses `build/devvit/{client,server}`. Platform build-plugin source belongs in `tooling/`, outside generated output.

The shared release registry defines these paths for the eight browser targets and every neutral handoff destination. The neutral source ZIP is prepared in Netflix's build folder, then copied into each destination's own build folder. Android already writes APKs and AABs into its Gradle project's `android/app/build/outputs/`. Backend and notification-manager outputs have separate project contracts.

For a checkout with older root build files, run `pnpm migrate:game-builds` to inspect the relocation plan and `pnpm migrate:game-builds --apply` to move them. The Linux migration uses GNU `mv` without copying or replacing existing files, refuses destination conflicts or unresolved release attempts, and preserves archive and receipt contents. Re-run the target preflight before a future upload to regenerate its singleton gate with the new path and current source revision. Historical receipts are not rewritten. Existing test reports are evidence rather than game build artifacts and retain their recorded locations.

Android remains one native workspace. Its Gradle project, signing configuration and device helpers move together; shared imports resolve directly to root `src/` folders. Machine-local configuration and upload keys remain ignored and private. Changes to native directory depth require updating Metro, TypeScript, test aliases and device/emulator repository-root calculations together.

Firebase still deploys only `firebase-functions`, with Node 22, its existing regions, and zero reserved warm instances. Every Functions build recreates the ignored `.build-source` tree inside that directory, clears old compiled output, and audits the resulting archive. The Firebase predeploy hook runs that same build command.

Preparation copies canonical shared source and provider server dependencies into repository-shaped paths within `.build-source`. An archive-local CommonJS boundary preserves server emission without rebuilding or vendoring a shared package. TypeScript follows imports from the authoritative server entries and creates the archive-local `lib` tree. Staging a browser source file does not include it in the compiled deployment graph. The Functions entry is `lib/firebase-functions/src/index.js`. Generated source copies and compiled output are build artifacts. Maintenance scripts, source discovery, export and capacity audits, and cycle checks follow those same canonical roots.

Follow the standing Jest upload and activation authorization in [AGENTS.md](../../../AGENTS.md) and the [Jest release runbook](../../jest/jest-html5-operations.md#build-and-upload) after completing a Jest game build. Other game uploads require an explicit user request. Jest release preparation retains its clean-source snapshot, Bubblewrap isolation, credential permissions, token-on-stdin boundary, source/artifact hashes and upload receipts. Uploads run from `main`. Processing completion must be observed before reporting an upload complete. Publication and review submission remain separate. Jest end-to-end checks use hosted unpublished previews when testing is requested.

## Directory size

Project-owned directories contain at most 20 direct non-test files. Tests are exempt and remain in their existing locations. Installed dependencies and generated or ignored build outputs are excluded. Split production files by responsibility and move callers with the canonical source. See the [Functions source layout](functions-source-layout.md) for the backend application of this rule.

## Verification and history

Run tests and browser harnesses only when explicitly requested. Build the artifacts needed for a change or upload, and use the static platform-layout and dependency guards to check source placement. GitHub Actions remains manual-only behind its runner-usage confirmation gate; ordinary commits and pushes do not authorize hosted runs.

Active operational documents use current paths. Dated evidence, research and historical ADRs retain the paths and revisions that were actually observed. For those older records, `packages/core`, `packages/solo`, `packages/hosted`, and `packages/web-game` describe the former shared workspaces. Earlier records use `packages/portal` for the web client, `packages/android` for the native root, and `packages/reddit-app` for the Devvit root. The intermediate `src/core`, `src/solo`, `src/hosted`, and `src/web` folders also appear in older records. Use the feature layout to find current owners rather than rewriting historical results.

The Sentry background worker remains in `tooling/sentry-worker`. Its automated repair policy covers shared source plus Jest/Facebook source, server code and scripts. Native and other provider roots remain outside that policy. Repair PRs target `main`. Signed main-base checks, deployed-version verification, exact-head merge checks and deployment authority remain required. See [the worker runbook](../../sentry-worker/README.md).
