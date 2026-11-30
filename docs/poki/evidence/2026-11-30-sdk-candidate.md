# Poki SDK candidate — 30 November 2026

Status: **locally packaged; not uploaded, accepted or live on Poki**.

| Evidence | Value |
| --- | --- |
| Branch | `deploy/poki` |
| Clean source commit | `5a9a0b9b5ef2bb9f7c0732cf3ccf553ab4f27d5d` |
| Archive | `platforms/web/poki/build/build-poki.zip` |
| ZIP SHA-256 | `e57f12bf47d788b2538e46ce14506593dd2e6714ed080a6ca0ae16cfda581c09` |
| ZIP bytes / runtime files | 1,037,464 / 26 |
| Uncompressed runtime bytes | 2,007,722 |
| Content SHA-256 | `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020` |
| Dependency evidence SHA-256 | `db506bb6fba49f36903a3c55c75e659d7d3e58f88af2c2a0b5cbdbf85e9586af` |

The [captured manifest](2026-11-30-sdk-candidate.manifest.json) records every runtime file hash, native APIs and outstanding gates. Immutable local receipt copies are under `platforms/web/poki/build/.poki-release-receipts/`. This documentation commit follows the source commit; it does not change the packaged game or replace its recorded source identity.

`node scripts/release/run-platform-release.mjs poki` succeeded from the clean source revision. It ran platform layout, source boundary, generated content, 16-locale, TypeScript and production build checks; then audited SDK consumers, isolated dependency ownership, delayed game bootstrap, runtime URLs, content completeness and artifact inventory. Packaging compared every ZIP member's bytes to the audited SHA-256. The archive contains the complete Classic/Daily content, with 180 Classic riddles in each of 16 locales.

Independent read-only review checked lifecycle/ad settlement, same-round hint authority, shared start guards and keyboard behavior. Two findings were fixed before packaging: Space retains native button activation, and the pause dialog makes background controls inert while containing/restoring focus. No further actionable static findings were reported.

No automated test suite, browser harness, hosted SDK validation or device acceptance was run. The build emitted existing Vite/Node module-format compatibility notices; all required commands exited successfully.

Remaining release gates: developer access, a compatible non-exclusive agreement, factual listing/team details and three gameplay screenshots, exact-artifact Inspector/device acceptance, provider review and publication. Backend identity needs account-manager token-verification credentials and approved network access; authoritative online multiplayer remains outstanding. AUDS remains disabled until a real live Poki game qualifies. Paid purchases are absent. See the [API inventory](../sdk-contract.md) and [release runbook](../README.md).
