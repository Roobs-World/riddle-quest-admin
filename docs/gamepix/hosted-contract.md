# GamePix hosted integration contract

Checked 30 November 2026 against the [official SDK guide](https://partners.gamepix.com/sdk/doc/javascript) and [submission rules](https://partners.gamepix.com/guidelines/submission). The coordinator independently read the owner portal guide at 04:11 UTC. Verified game ID: `1DE8SQ`.

The shared hosted game will use a provider-owned HTTPS JSON gateway to canonical Firebase server authority. The browser must exclude Firebase, external analytics and foreign commerce/ad SDKs. Native storage remains suitable for compact guest saves; authenticated economy and multiplayer remain server-owned.

Authentication uses a fresh `user.getUser()` token per request. `requestLogin()` requires a user action. `authChanged` retires changed-account work; renewal of the same account preserves it. Tokens must never be logged or persisted. The server verifies RS256, issuer `https://auth.gamepix.com`, audience `gpx:game:1DE8SQ`, `gid`, bounded `iat`/`nbf`/`exp`, `jti` and subject against `https://auth.gamepix.com/.well-known/jwks.json`. Display fields are never trusted identity. Expired-token responses permit one fresh-token retry.

Native room presence uses `updateRoom` for every room state and `leftRoom` on exit. Startup invite parameters precede instant-room creation; live joins use an installed/removable listener. Parameters are untrusted and bounded; the server decides room existence, capacity and eligibility. Friends are snapshots, and accepted `joinFriend` requests still require a delivered invite and server admission. Backpack and invitation panels require user action.

Guest solo remains available. Hosted login, exact CORS origins, gateway deployment, race rollout and native commerce verification are activation gates. No guest economy import, client score reward, external Stripe checkout or hosted acceptance is implied. This document defines the implementation boundary, not completed integration evidence.
