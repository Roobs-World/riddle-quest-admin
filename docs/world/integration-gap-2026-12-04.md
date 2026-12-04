# World Mini App integration gap — 4 December 2026

Status: technical investigation only. No game build, deployment, submission or device verification was performed. The release coordinator observed an account/team and app `app_de60424a48219874bc8b27d920c56a3a`; no game URL or artifact was configured. The developer-terms contribution licence needs scope clarification before supplying game content.

## Verified source

Live `git ls-remote` confirms `deploy/world` at **`5e2bafb1ed2296d9f42919cb81176acbf93d9c1f`**. There is no registered World worktree. The local branch is stale at `b5a942a6ac137a087122bb7f7891fe4b3f0cc04a`; use the remote commit for subsequent work. All paths below refer to the [verified remote source](https://github.com/Roobs-World/riddle-quest-admin/tree/5e2bafb1ed2296d9f42919cb81176acbf93d9c1f).

| Area | Current implementation |
| --- | --- |
| Release | `platforms/web/world/release.json` is the only World platform file. `pnpm release:world` creates a neutral review archive; it does not publish. |
| Build | `scripts/release/html5-handoff-preparation.mjs:13,23` builds Netflix and copies its ZIP to `platforms/web/world/build/build-world-mini-app-review.zip`. Its manifest records `deploymentReady: false`. |
| Game | Netflix entry → `src/app/standalone/main.tsx:19` → `SdkLocalFullGame` → `LocalFullGame` → `PlayHostApp`. Classic/Daily gameplay, earned coins and achievements are local; multiplayer and commerce are disabled. |
| Save | `standaloneSdk.ts` uses `localStorage` key `riddle-quest:netflix:save-v1`. There is no authenticated or synchronized World save. |
| Integration | No World Vite target, MiniKit package/adapter or configured app ID was found in the inspected source/package files. Netflix's artifact rules prohibit network APIs and provider integrations, so it cannot be relabelled as an integrated World build. |

The source audit requires bundled content across 16 locales and 180 Classic riddles; this was not a fresh artifact audit. A scoped review found deterministic coin rewards, not a random-prize mechanic.

## Current official requirements

[World's review policy](https://docs.world.org/mini-apps/guidelines/policy) requires meaningful SDK use, a complete final app, accessible review access, accurate listing/contact information, appropriate data consent/minimization, reliable Android/iOS operation under poor connectivity, and synchronized progress between platform versions. Approval remains discretionary. The policy permits creative MiniKit uses; it does not mandate payments or biometric verification for every game. Local-only progress therefore remains a material gap, not an established compliant release design.

[MiniKit is framework agnostic](https://docs.world.org/mini-apps/quick-start/installing), so React/Vite can remain. Current [MiniKit 2.x](https://docs.world.org/mini-apps/migration/minikit-v2) uses top-level async methods and `{ executedWith, data }` results; failures throw. World ID verification is a separate IDKit integration. Older `commandsAsync`/MiniKit `verify` examples should not drive new work.

[App guidance](https://docs.world.org/mini-apps/guidelines/app-guidelines) calls for mobile navigation, clear loading feedback and a 2–3 second initial-load target. [WebView constraints](https://docs.world.org/mini-apps/more/webview-spec) include no new windows and no iOS alert dialogs. The [design guidance](https://docs.world.org/mini-apps/guidelines/design-guidelines) also requires attention to native controls, keyboard clearance and safe areas.

## Proposed consumers and implementation boundary

| Proposed integration | Real game use and remaining work |
| --- | --- |
| MiniKit initialization and safe areas | Dedicated World entry initializes the SDK once and maps `MiniKit.deviceProperties.safeAreaInsets` into the game layout. Initialization exposes wallet/verification context; avoid forwarding or storing fields the game does not need. [Initialization contract](https://docs.world.org/mini-apps/quick-start/init). |
| Native haptics | Use [`sendHapticFeedback`](https://docs.world.org/mini-apps/commands/send-haptic-feedback) for a completed riddle. `onCompletionCommitted` in `SdkLocalFullGame`/`LocalFullGame` is an existing seam; no haptics implementation currently exists. Respect preferences and make failure non-blocking. |
| User-triggered sharing | [`MiniKit.share`](https://docs.world.org/mini-apps/commands/share) can share a result or [Mini App link](https://docs.world.org/mini-apps/sharing/quick-actions). The current local shell supplies no sharing capability. Wire a deliberate consumer without implying referral rewards or available multiplayer; handle cancellation without awarding anything. |
| Synchronized save, if selected | [`walletAuth`](https://docs.world.org/mini-apps/commands/wallet-auth) offers signed authentication without a payment or World ID proof. It requires a server-generated nonce and server verification before mapping to an account/save. Use explicit consent and minimal data. This is a proposed design, not an implemented backend or approval claim. |

Create a World-specific entry, SDK adapter, build target, runtime dependency declaration, artifact audit and release contract under `platforms/web/world`, reusing shared gameplay. Preserve the existing Netflix boundary and all other provider/backend behavior. Payments, transactions, biometric checks, contacts, notifications and analytics have no demonstrated need in this free-game proposal.

**Save safety is not a plug-in replacement:** `src/app/services/localHostServices.ts:115` turns a load error into an empty save; line 117 resets invalid/future saves; lines 123–124 update memory before persistence completes. A network-backed store requires recoverable loading/error states, conflict/version handling and confirmation of persistence before these local assumptions can support reliable sync. Shared account/economy contracts and currently deployed backend code must be preserved.

## Remaining decisions and evidence

1. Clarify how the contribution-licence provisions apply before supplying game content.
2. Select and document the progress-sync contract. Haptics/share plus local saves alone cannot be called compliant with the published synchronization rule; any narrower interpretation remains unconfirmed.
3. Implement the isolated World target and applicable consumers, then build and audit its exact artifact. No backend deployment is authorized by this report.
4. Configure a stable game URL and complete listing/support/privacy information. Observe native commands, save recovery and mobile layout in World App before asserting readiness; no such verification occurred here.
5. Submit only after those gates are resolved, and distinguish submission, approval and public listing in the tracker.
