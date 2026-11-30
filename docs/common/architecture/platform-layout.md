# Kongregate source ownership

The owner requested the isolated `kongregate-release` branch on 30 November 2026. Its base is `kongregate` at `b5a942a6ac137a087122bb7f7891fe4b3f0cc04a`. The branch contains one deployable game; other platforms and their deployment projects are removed here.

`platforms/web/kongregate` owns the HTML entry, platform adapter, SDK initialization, account-scoped local saves, statistics and release packaging. `src` retains the local gameplay, save, progression, content, presentation and localization modules this game uses. Shared modules must not import provider SDKs.

Bundled content and its compiler remain canonical and reproducible without Firebase or another platform's build. Preserve riddle identifiers, content versions and serialized saves when reorganizing files. Historical `YouTube` names in shared local-game types and serialized content reflect the original implementation; they do not load that provider's SDK.

Generated runtime assets live in `platforms/web/kongregate/build/dist`. Upload archives, manifests and immutable private receipts are siblings under `build`, outside the runtime directory. Packaging requires the authorized branch and the same clean source commit throughout the build. Artifact audits reject foreign SDKs, credentials, commerce and unreviewed external requests.

The browser game uses Kongregate display identity and local storage. It has no deployed backend, cloud save or server-authoritative account/economy in this branch. Removing backend source from this branch does not delete or change any deployed backend or other branch.

Platform documentation lives in `docs/kongregate`; shared documentation lives in `docs/common/<module>`. Update callers when moving files and retain one canonical implementation.
