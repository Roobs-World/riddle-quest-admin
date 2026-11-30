# Discord Activity architecture

Implementation checklist: grounding and alternatives complete; identity, network, shared multiplayer, native coin commerce and signed offline reconciliation implemented; frontend/backend builds and static boundaries pass. Exact-source packaging and independent review are complete; see the [candidate evidence](evidence/2026-11-30-native-candidate.md). Hosted/device acceptance remains separate. The architect skill's external runners are unavailable in this environment. Both candidates below were evaluated explicitly; root performs independent review.

## Existing game ownership

`PlayHostApp` consumes `createHostedPlaySession`, canonical `HostServices`, optional platform capabilities and account-scoped projection persistence. `createFirebaseHostServices` binds the existing browser Firebase Auth and typed callable functions; profile reads also use a callable. Solo and race authority remains in shared Firebase transactions. Native trophies, participant lists or purchase dialogs cannot directly change balances. The existing operation lease prevents account deletion from racing authenticated writes.

## Alternatives and decision

A: use the canonical Firebase host services behind fixed Discord URL mappings, initialized before Firebase imports. B: build a new Discord RPC gateway and reproduce the host-services surface. A is the base because it retains one authority implementation and preserves existing validation, recovery and races. B centralizes transport but duplicates dozens of already typed operations and their error semantics. Native OAuth and entitlement operations still belong in target-specific server modules, rather than adding a general forwarding proxy.

The frontend boot owns the SDK and network mapping lifetime. An authenticated owner owns native session, projection persistence, commerce and Activity instance callbacks. Retirement prevents stale async UI or authentication changes. `DiscordHostedGame` receives only the authenticated owner and native session, and composes the canonical game.

## Boundary sketch

- `beginDiscordAuthorization(instanceId)` issues an expiring, single-use server PKCE challenge. The native authorize command binds the code to it.
- `exchangeDiscordIdentity(requestId, code, recreate)` verifies OAuth application/user and Bot API Activity membership. Provisioning is transactional; a challenge predating account deletion cannot establish a later generation.
- `readDiscordIdentityForUid(transaction, db, uid, generation)` validates immutable provider identity, matching profile and the permanent deletion guard. Instance roster from the client is presentation only.
- Native SDK `authenticate` must return the same immutable user the server verified. Firebase Auth remains in memory and initialization waits for exact proxy mappings.
- The server checks Activity membership before multiplayer admission and binds shared instance discovery to that verified membership. No peer or client-provided participant list settles races.
- Commerce maps approved native IDs to server products, verifies entitlements, grants idempotently and consumes only after durable fulfillment. Client SDK outcomes request reconciliation only.
- Account deletion stops new writes, drains prior leases, deletes projections and preserves pseudonymous generation/payment replay guards. Secrets and refresh tokens never enter the browser artifact.

## Tradeoffs and activation gates

Proxy mappings must be configured for each exact required Firebase host; no generic open proxy is created. A missing application ID, backend configuration, Bot/OAuth secrets or SKU approval leaves the affected capability unavailable. Browser transport and hosted native behavior require later Discord acceptance. This implementation does not run tests, browser harnesses, provider writes or external deployment.
