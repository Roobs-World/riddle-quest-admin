# CrazyGames online integration

The owner explicitly included online multiplayer and the paid shop on 30 November
2026. The native solo SDK checkpoint is `b0e7917e8`; it is not the completed online
release. All further work remains on `deploy/crazygames`.

## Authority and session ownership

Unsigned CrazyGames guests retain Classic/Daily play using the SDK Data module.
Signed-in players use the existing Firebase game authority through a dedicated
CrazyGames provider identity. Native sign-in retires the guest session before
starting the online session. Local coins, outcomes and cached profiles are never
imported as trusted server balances. An automatic account merge is not part of
this flow.

The browser obtains a fresh native `IN_GAME_AUTH` JWT and submits it to
`exchangeCrazyGamesIdentity`. The server verifies the official signing key,
validity and exact configured game ID, then provisions one provider/account
generation transactionally. The response contains Firebase custom credentials,
renewable App Check credentials, UID and account generation. Identity display
data and `__dangerousUserId` cannot authorize requests.

Native account changes synchronously retire gameplay, storage, requests, ads,
commerce and rooms. Firebase browser identity is held in memory, so another tab
cannot replace an active provider session. Deletion must revoke its exact
generation and prevent a cached pre-deletion provider JWT from recreating it.
For subsequent generations the JWT must be issued after the deletion timestamp
plus the accepted 30-second clock tolerance; otherwise exchange returns
`409 fresh-identity-required`. Provider token caching may therefore require a
new native assertion before the player can create a new account.

See the [game ID contract](game-id-contract.md) for the shared opaque-string
validation and the distinction between an assigned authentication ID and portal
draft/build identifiers. Exact signed-claim equality remains mandatory.

## Multiplayer

The shared recorded/live race authority remains the source of questions, guesses,
results, rewards and permissions. CrazyGames room APIs report actual server rooms
and route native invitations into the game's normal acceptance path. A
viewer-specific ticket ID is not a shared room ID. Public room reporting uses a
server-issued opaque canonical identifier and is not joinable; private rooms
use the validated private challenge and joinability state.

Provider lifecycle telemetry observes actual playable single-player and live-race
states. Lobby, result, modal and guidance screens do not count as active play.
The platform audio override is independent of the player's sound preference.

## Shop and rewarded continuation

The native Store catalog supplies current user-specific prices. Checkout remains
signed-in and provider-availability gated. A successful browser purchase callback
alone cannot award currency: verified Xsolla fulfillment must resolve a unique
order and apply grants/refunds transactionally. Uncertain checkout reconciliation
must not silently open a second charge. The Store/Xsolla invitation, real project,
catalog and webhook provisioning are external prerequisites.

Rewarded continuation follows the existing game's bounded extra-attempt policy:
CrazyGames' `adFinished` is not a signed impression receipt. The server independently
checks the exact account, exhausted game session and idempotent request, and limits
the extra attempt. It does not grant arbitrary coins. Guest rewarded hints remain
within the isolated local save authority.

## Release boundary

Engineering compilation can proceed before a portal game exists. Release
packaging must pass `check-crazygames-online.mjs`, which requires the real game ID,
the existing game's public Firebase configuration and its exact HTTPS identity
exchange origin. Hosted token exchange, provider activation, two-player behavior,
purchase fulfillment and account transitions remain separate acceptance work.

The earlier upload candidate is superseded by this scope. It remains on disk as
historical evidence and must not be described as the full online build.

The authenticated portal was inspected after the owner returned browser control.
My Games was empty; the new-game form requires an upload before Preview and exposes
no saved game ID. For that initial provisioning step only, a clean source may run
`node platforms/web/crazygames/scripts/prepare-crazygames-release.mjs --portal-bootstrap`.
This requires an absent game ID, preserves the public backend configuration checks,
and seals a separate `build-crazygames-portal-setup.zip` receipt with
`purpose: portal-setup-only`. Its signed-in online path remains unavailable.
Do not submit it for review. Once the actual game ID and iframe origin are known,
configure/deploy the backend and create a new committed release candidate.

Setup upload now exists as draft `ca04d0bb-1715-402c-b830-be2222501929` with
observed iframe origin `https://riddle-quest-edo.game-files.crazygames.com`.
The draft UUID is not yet verified as the User JWT's game ID. Keep Progress Save
set to the SDK Data Module: selecting the mutually exclusive backend progress
radio disables Data and prevents guest/recovery loading. The corrected preview
loads the guest menu; online authority and purchases remain unverified.

## Verified game ID — 1 December 2026

With owner approval, a CrazyGames player session (Google sign-in) opened the draft's QA preview and read only the decoded claims of an SDK User Token; the token itself was neither stored nor printed. The verified `gameId` claim is `190927` (claims: `userId`, `gameId`, `username`, `profilePictureUrl`, `iat`, `exp`). This is distinct from the draft UUID `ca04d0bb-1715-402c-b830-be2222501929`.

`VITE_CRAZYGAMES_GAME_ID` is deliberately left unset. Setting it routes signed-in players to the hosted game, and the deployed shared backend (from `deploy/web`) has none of this branch's CrazyGames session, race, presence or deletion support. Online activation therefore waits for a consolidated backend that serves web, Jest, CrazyGames and Game Jolt together, followed by `CRAZYGAMES_GAME_ID=190927`, the origins, Firebase app ID and UID secret configuration and a deliberate deployment.

## Online activation — 2 December 2026

The consolidated backend (`backend/platform-integrations`) was deployed to production on 1 December 2026. Its CrazyGames identity endpoints are configured for game ID `190927`, the observed iframe origin `https://riddle-quest-edo.game-files.crazygames.com` and this build's public Firebase web app. `VITE_CRAZYGAMES_GAME_ID=190927` is now set, so signed-in players take the hosted path. Commerce and rewarded continues remain disabled on the server. Hosted QA-preview sign-in, races and account transitions still need acceptance before review submission.
