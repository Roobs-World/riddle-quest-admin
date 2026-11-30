# Discord native candidate — 30 November 2026

The native Activity and authoritative backend are implemented on `deploy/discord`. Independent read-only review found no remaining release-blocking source issue. This record describes a local, clean-source release candidate; it does not establish a configured, deployed or public Discord Activity.

| Evidence | Exact value |
| --- | --- |
| Source commit | `d950e31af84e74915d3f4ee46c68f60742c341f2` |
| ZIP | `platforms/web/discord/build/build-discord.zip` |
| ZIP SHA-256 | `74f49f43e05084352cc875e6a21f7a7c5e444de3c93d35c314eaeec1a6aa1052` |
| ZIP bytes | 2,791,212 |
| Runtime inventory | 406 files / 4,487,288 bytes |
| SDK | `@discord/embedded-app-sdk@2.5.0` |
| Dependency evidence SHA-256 | `91e774a2442d9c78183f5fb6eaa90cefc8d837f1f8cbb0d100845dda35049e77` |
| Backend compiled inventory | 596 files / 3,368,769 bytes |
| Backend inventory SHA-256 | `febc38c2e49faeb2dde805b040717722abc4616626a375a63e33e512ab3fc663` |
| Full manifest SHA-256 | `d3b0514262e2853f9d700cf60211f20bab133cfc55296c74769d72a47c2593a1` |

The [complete manifest](2026-11-30-native-candidate.manifest.json) records every runtime and compiled backend file hash. The immutable local ZIP/receipt are retained under `platforms/web/discord/build/.discord-release-receipts/`. The coordinator owns the additional root `dist/discord/` export. This evidence commit changes documentation only; the artifact continues to identify the source commit above.

`pnpm release:discord` passed from that unchanged clean commit: TypeScript, native Vite build, exact SDK/dependency/API consumer and provider-boundary audit, same-origin CSP checks, backend compilation, module-cycle/deployment layout and function capacity audits, and ZIP-to-inventory comparison. The backend deployment audit covers 298 modules / 598 upload files; its compiled JavaScript/maps inventory is the 596 files above. The existing shared mixed dynamic/static race-contract import and Node module-type warnings are non-fatal; neither changes the runtime authority boundary. No tests, browser harnesses, device checks, provider writes or deployment were performed.

Implemented consumers include verified PKCE OAuth/Firebase identity and generation-safe deletion recovery, exact Discord network mappings, native context/lifecycle/presence/invite/share, server-verified Activity membership before canonical live races, and native consumable billing with verified idempotent fulfillment, revocation/debt recovery and signed offline entitlement webhooks. The [API inventory and runbook](../release.md) define unsupported, irrelevant and approval-gated capabilities.

Before activation, configure and verify the real application/Bot/OAuth/Firebase values, secrets, exact proxy mappings, native SKU catalog/monetization, signed webhook enrollment, both schedulers, cleanup/TTL, race rollout and localized content. Paid activation additionally requires observed queue depth and oldest pending event age: the current worker handles only two queued jobs per five minutes. Validate actual provider pagination, purchase/refund recovery and product presentation. Desktop/web and Android hosted acceptance, accessibility and two-account races remain unverified. Listing/account/live URLs and public discovery remain provider setup work.
