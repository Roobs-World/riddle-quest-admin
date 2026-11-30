# One-shot target release

Run every release target from the repository root:

```bash
pnpm release:all
```

Current scope is platform-specific HTML5 delivery only. Standalone web hosting and
all PWA builds are excluded from this command, packaging, verification and future
submission work.

The command first runs `pnpm verify:all-targets`. No target release adapter starts unless that shared gate succeeds. It then runs all configured provider and distribution adapters in a deterministic order and stops at the first failure.

Single-target and combined releases perform their build, type, security, artifact and packaging checks without starting local unit suites, emulators or browser harnesses. A successful handoff records those checks only. Gameplay acceptance remains a separate manual procedure against the exact uploaded private version on the provider's supported hosts.

Every deployment must use the destination's relevant supported official APIs.
Targets with an implemented adapter declare `platformApi` in their release
definition: the runtime, contract document and artifact audit. The release plan
prints this status, and automated remote actions reject an unverified API
contract. Generic review archives explicitly retain `deploymentReady: false`
and an unverified API status; copying a neutral ZIP does not complete an SDK
integration. A documented `not-required` decision needs current official
evidence. Unavailable or approval-gated services remain disabled.

Kongregate now has a dedicated SDK build and immutable package rather than a
copy of Netflix's neutral archive. Use `pnpm release:kongregate` and follow the
[Kongregate release guide](../../kongregate/kongregate-release.md) for its account,
statistics, upload agreement and hosted preview requirements. An integrated API
status records source support, not provider approval or successful live delivery.

Review the complete plan without building, uploading, packaging, or publishing:

```bash
pnpm release:all --dry-run
```

Each adapter preserves the provider's current delivery boundary. Jest uploads and activates automatically. Facebook, YouTube, and Reddit produce their existing immutable portal handoffs. Netflix and Yahoo produce validated isolated artifact directories until their private partner upload tools are available. Every supported HTML5 distributor receives a distinct ZIP and SHA-256 manifest. The configured itch.io Butler stage can publish after the initial project exists; the other public portals retain manual account, contract, upload, or review steps unless their release plan explicitly says otherwise.

The `Release all platforms` GitHub Actions workflow is manual-only and requires the explicit runner-usage confirmation gate. A tag or push does not authorize hosted runner usage. It executes `pnpm release:all`, including Jest's build upload and activation without game publication and every current target's validated handoff, packages the audited provider-neutral and distribution-specific builds, builds the release dashboard, and retains the complete handoff as one immutable Actions artifact. It uses the existing `jest-production` environment so the established Jest release credentials and any environment protection rules remain authoritative.

After the initial itch.io project page exists, configure repository secret `ITCH_BUTLER_API_KEY` and repository variable `ITCH_GAME_TARGET` (for example `roobsworld/riddle-quest`). The same workflow then publishes the verified neutral archive through itch.io's official Butler transport. Missing itch.io configuration is reported as a tracked skip and does not misrepresent the other portal handoffs as published.

On `deploy/crazygames`, CrazyGames uses its dedicated SDK v3 artifact and immutable package; see `docs/crazygames/crazygames-release.md`. Its Basic Launch does not monetize ads. Newgrounds still uses the neutral review archive on this branch. Both require authenticated portal upload and review. Discord, GamePix, GameDistribution, GameMonetize, and Yandex require isolated provider adapters and application identifiers before their release stages can be enabled. Poki remains on hold and only non-exclusive distribution terms are permitted.

Y8, Playgama, Amazon Appstore Web App, and JioGames HTML5 are included as reviewed handoffs. Y8 starts with an ad-free ZIP. Playgama requires contract and syndication-overlap review before an isolated Bridge adapter. Amazon requires Fire Web App compatibility testing before isolated Amazon IAP work. JioGames requires partner approval and the current set-top-box SDK before ads or IAP can be implemented. See `docs/common/releases/research/additional-html5-release-targets-2026-09-21.md` for the first-party evidence and exact boundaries.

Famobi, GamePush Distribution, SOFTGAMES, and WGPlayground are also included as contract-review handoffs. Each starts with a provider-neutral ZIP. No advertising, IAP, source disclosure, or downstream syndication is enabled until a compatible non-exclusive agreement and authenticated technical contract are reviewed. See `docs/common/releases/research/further-html5-release-targets-2026-09-21.md` for the current first-party evidence.

Miniplay, Kizi, and Huawei Quick Game are included as the next gated handoffs. Miniplay and Kizi receive provider-neutral browser archives for account and commercial review. Huawei receives a neutral feasibility archive only; the dedicated RPK wrapper and all Huawei services remain blocked until UK onboarding, countries, agreement terms, and service eligibility are confirmed. See `docs/common/releases/research/additional-release-targets-round-3-2026-09-21.md`.

GameFlare Distribution and Shockwave are the final browser-only additions found by the current market review. GameFlare receives an ad-free neutral archive and may monetize around the game only if its contract remains compatible. Shockwave receives a neutral review archive until its official mandatory SDK and ad behavior are reviewed. See `docs/common/releases/research/additional-release-targets-round-4-2026-09-21.md`.

AirConsole, World App Mini Apps, and Farcaster Mini Apps extend coverage to controller-driven and hosted mini-app ecosystems. Their neutral archives are planning inputs: AirConsole still needs a phone controller, World needs a free-versus-wallet commercial decision, and Farcaster needs a stable domain plus signed manifest. Base compatibility is recorded as a future Farcaster client receipt instead of a duplicate build target. See `docs/common/releases/research/additional-release-targets-round-5-2026-09-21.md`.

Pi Apps Platform and MiniPay Mini Apps are hosted-web candidates with manual account and terms gates. Pi advertising remains disabled because repository policy reserves rewarded and interstitial formats for Facebook. Both targets start commerce-disabled; cryptocurrency payments require a separate legal and commercial decision plus server-authoritative fulfillment. See `docs/common/releases/research/additional-release-targets-round-6-2026-09-21.md`.

Zoom App Marketplace adds an embedded collaboration surface and stays commerce-disabled until Marketplace eligibility and entitlement verification are reviewed. The previously researched PWA Directory destination is excluded from current scope. See `docs/common/releases/research/additional-release-targets-round-7-2026-09-21.md` for historical research.

Miro Marketplace is included as a gated team-building integration candidate. Its artifact must remain ad-free, add meaningful facilitator and board-result behavior, and complete a controlled beta above Miro's published adoption thresholds before Marketplace review. See `docs/common/releases/research/additional-release-targets-round-8-2026-09-21.md`.

Greenhouse Games, OzoGames, and SlowDen add an educational subscription catalog, a non-exclusive browser publisher, and a hosted-link discovery listing. Greenhouse requires a separate CSP-safe artifact with ads, IAP, analytics and external dependencies removed. OzoGames remains ad-free until written commercial terms arrive. SlowDen adds no platform SDK or commerce. See `docs/common/releases/research/additional-release-targets-round-9-2026-09-21.md`.

NoAdsGames accepts an ad-free hosted HTTPS game or HTML5 ZIP without exclusivity. The workflow creates `build-noadsgames-review.zip` and its digest manifest; authenticated API submission and mandatory human review remain checklist gates. See `docs/common/releases/research/additional-release-targets-round-10-2026-09-21.md`.

YalGames accepts non-exclusive HTML5/WebGL games through a manual hosted-URL submission. The workflow creates `build-yalgames-review.zip` and its digest manifest with ads and commerce disabled; editorial contact, review and publication remain manual. See `docs/common/releases/research/additional-release-targets-round-11-2026-09-21.md`.

Rando.gg accepts a non-exclusive developer-hosted HTML5 iframe URL. Its workflow handoff stays ad-free and commerce-disabled pending written monetization terms; submission and review remain manual. The previously researched PWAStore.io destination is excluded from current scope. See `docs/common/releases/research/additional-release-targets-round-12-2026-09-21.md` for historical research.
