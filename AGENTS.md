# Repository instructions

- This owner-requested `kongregate-release` branch is based on `kongregate` at `b5a942a6ac137a087122bb7f7891fe4b3f0cc04a`. It is an explicit exception to the main-only policy. Develop, commit and push Kongregate work here. Other branches and deployed services remain independently maintained.
- This branch contains the Kongregate HTML5 game only. Provider adapters and release tools belong in `platforms/web/kongregate`; reusable local gameplay, save rules, content and localization belong under `src`. Read `docs/common/architecture/platform-layout.md` before changing ownership.
- Do not restore other gaming-platform SDKs, native apps, backend deployments, advertising or purchases into this branch. Jest unit-test tooling is unrelated to the Jest gaming platform and remains available.
- Kongregate identity partitions local saves; it is not a server-authentication credential. Preserve guest/account isolation, validated save recovery and session retirement. Statistics never grant currency or prove server-authoritative results.
- Use the official Kongregate JavaScript API for initialization, identity, login and statistics. Submit validated Max statistics at session readiness and after committed wins; guests do not submit. Do not invent unsupported APIs.
- Keep content identifiers and existing save formats stable. Content must be bundled and pass the release-content audit. New visible text must cover all supported locales.
- Store platform documentation and evidence in `docs/kongregate/`, common documentation in `docs/common/<module>/`, and maintain `docs/README.md`.
- Run tests and browser harnesses only when the user explicitly requests them. Build artifacts needed for changes and uploads. A local SDK fixture is not evidence of successful hosted integration.
- Use `pnpm release:kongregate` for a clean-source, hash-bound upload package. The command prepares an artifact; upload, review submission and publication are distinct provider actions. The owner authorized launch when ready; verify the exact uploaded artifact and actual publication state before claiming it is live.
- No hosted Actions workflows are retained on this branch. Do not enable Actions or spend hosted runner allowance without an explicit request and runner-usage confirmation gate.
- Keep credentials and private preview access keys out of source, evidence, archives and public messages.
