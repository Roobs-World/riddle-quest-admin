# Repository instructions

- This owner-requested `itch-release` branch starts from `kongregate-release` at `43a52bad0472439fd2544b74c77b0de795172717`. It is an explicit exception to the main-only policy. Develop, commit and push itch.io work here. Other branches and deployed services remain independently maintained.
- This branch contains the standalone itch.io HTML5 game only. Its adapter and release tools belong in `platforms/web/itch`; reusable local gameplay, save rules, content and localization belong under `src`. Read `docs/common/architecture/platform-layout.md` before changing ownership.
- Do not restore other gaming-platform SDKs, native apps, backend deployments, advertising or purchases into this branch. Jest unit-test tooling is unrelated to the Jest gaming platform and remains available.
- itch.io requires no runtime SDK. Progress is browser-local under `riddle-quest:itch:save:v1`; it is not linked to an itch.io account or synchronized across devices. Surface storage failures through validated recovery rather than silently replacing saves.
- Keep content identifiers and existing save formats stable. Bundle all gameplay content. New visible text must cover all supported locales.
- Store platform documentation and evidence in `docs/itch/`, common documentation in `docs/common/<module>/`, and maintain `docs/README.md`.
- Run tests and browser harnesses only when explicitly requested. The owner authorized the release checks for this work. Build artifacts needed for changes and uploads; local acceptance alone does not prove a hosted deployment.
- Use `pnpm release:itch` for a clean-source, hash-bound upload package. This only prepares an artifact. The owner explicitly requested deployment; verify the exact upload, hosted gameplay and public visibility before reporting it live.
- No hosted Actions workflows are retained on this branch. Do not enable Actions or spend hosted runner allowance without an explicit request and runner-usage confirmation gate.
- Keep credentials and private preview keys out of source, evidence, archives and public messages.
