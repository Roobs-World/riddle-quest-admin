# itch.io source ownership

The owner requested the isolated `itch-release` branch on 30 November 2026. Its base is `kongregate-release` at `43a52bad0472439fd2544b74c77b0de795172717`. It contains one deployable standalone game. Kongregate source and other platform integrations are absent from this branch.

`platforms/web/itch` owns the HTML entry, browser-local adapter, lifecycle integration, presentation frame and release packaging. `src` retains the local gameplay, save, progression, content, presentation and localization modules this game uses. Shared modules must not import provider SDKs.

Bundled content and its compiler remain canonical and reproducible without Firebase or another platform build. Preserve riddle identifiers, content versions and serialized saves. Historical `YouTube` names in shared types and serialized content reflect the original implementation; they do not load that provider's SDK.

Generated runtime assets live in `platforms/web/itch/build/dist`. Archives, manifests and immutable receipts are siblings under `build`, outside the runtime directory. Packaging requires the authorized branch and the same clean source commit throughout the build. Audits reject foreign SDKs, credentials, commerce and unreviewed external requests.

The adapter stores progress under `riddle-quest:itch:save:v1` on the browser's game origin. It has no account identity, cloud save or server-authoritative economy. Clearing browser data can remove progress. Storage errors reach the game's recovery UI. Visibility and window/page lifecycle signals pause and resume play.

Platform documentation lives in `docs/itch`; shared documentation lives in `docs/common/<module>`. Update callers when moving files and retain one canonical implementation. Removing unrelated source from this branch does not change any deployed backend or another branch.
