# Discord Activity integration contract

Researched 30 November 2026. This records the initial implementation research. The implemented consumers, exact build process and remaining provider gates are maintained in [the release runbook](release.md); this research is not a provider submission. The existing `deploy/discord` branch has been checked out for this destination. The owner authorized native API integration and release, with account approvals where required.

## Runtime and account boundary

Discord Activities are embedded web applications. Use the official `@discord/embedded-app-sdk`; the npm registry currently reports version `2.5.0`, integrity `sha512-FNoe5PbSkoKEbqPubaBmq6tlEMOftMjR3gu55YrdrrKmBfKKM4i9P/Z+Zxl0RZdJcKviBwVcTyYMMPM/aGex/w==`, and the [Discord-owned source repository](https://github.com/discord/embedded-app-sdk). Check installed command signatures when implementing; website documentation can describe newer client capabilities.

Initialize the SDK with the actual application ID and await `ready()`. Obtain an authorization code with minimal required scopes. Exchange it on the server using the application secret; verify the resulting user with Discord before issuing the existing Firebase session. Use SDK `authenticate` to establish client capabilities. Keep secrets, refresh tokens, verified identity binding and economy authority on the server. Do not trust client-supplied user, channel, participant or entitlement claims as authorization. See [the first Activity guide](https://docs.discord.com/developers/activities/building-an-activity) and [network security guidance](https://docs.discord.com/developers/activities/development-guides/networking).

## Relevant native consumers

| Capability | Intended Riddle Quest consumer |
| --- | --- |
| Ready, authorization and authentication | Real account startup, owner-scoped saves and recovery |
| Participant query and participant updates | Current Activity lobby roster; subscribe once and clean up on retirement |
| Instance ID | Shared lobby discovery, with server verification before admitting players to an authoritative race |
| Locale, platform behavior, layout and orientation events | Localized UI, mobile safe areas, keyboard and reduced-motion behavior |
| Rich presence | Current mode and lobby state without riddle answers or private data |
| Invite and sharing dialogs | Explicit player-requested invitation/result sharing; no automatic messages |
| SKU listing, purchase dialog and entitlement updates | Native shop only after monetization approval and real SKU configuration |

These are planned consumers, not claims that every command is already implemented. Unsupported commands on older clients must degrade without breaking play. See [the SDK reference](https://docs.discord.com/developers/developer-tools/embedded-app-sdk) and [production guidance](https://docs.discord.com/developers/activities/development-guides/production-readiness).

Users joining an Activity expect the same shared instance. The SDK exposes `instanceId` and participant updates; this context must connect to the existing server-authoritative multiplayer flow. A client roster alone is insufficient proof of membership. See [multiplayer integration](https://docs.discord.com/developers/activities/development-guides/multiplayer-experience).

## Network and purchase boundaries

Activity traffic passes through Discord's proxy. Configure exact URL mappings for the game and backend; avoid a generic forwarding proxy. The platform supports WebSockets but not WebRTC. Use `patchUrlMappings` only for necessary third-party networking after reviewing its global fetch/WebSocket/XHR effects. Preserve bounded requests, rate-limit handling and generation-bound Firebase account guards. See [networking](https://docs.discord.com/developers/activities/development-guides/networking).

Native purchases require monetization enablement. Map actual SKU IDs to the game's catalog, display provider prices with the SDK price utility, and verify entitlements through Discord's server API before granting anything. Fulfillment and consumable consumption must be idempotent, including interrupted requests and out-of-game purchases. Client purchase responses are hints to reconcile, never grant authority. See [Activity purchases](https://docs.discord.com/developers/monetization/implementing-iap-for-activities).

Invites are player actions and may be unavailable in DM contexts or without channel permissions. Result sharing uses a provider dialog and supported uploaded media, with explicit player choice. See [user actions](https://docs.discord.com/developers/activities/development-guides/user-actions).

## Release evidence still required

No current Discord application ID, OAuth secret, URL mapping, monetization approval, SKU catalog or hosted acceptance has been verified. Implement the target under `platforms/web/discord`, document actual consumers and absent capabilities, then build and audit the isolated artifact. Keep paid checkout disabled until its server contract and provider setup are verified. Account setup, client/device acceptance and public discovery remain separate release gates. No browser, account or provider mutation was performed for this research.
