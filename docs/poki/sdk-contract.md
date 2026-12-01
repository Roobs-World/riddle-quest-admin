# Poki native API contract

Reviewed against the official guides on 30 November 2026. Implementation lives in `platforms/web/poki/src`; shared rules and save transactions remain in `src/gameplay`. The emitted source graph and SDK consumer strings are audited by `scripts/audit-poki-artifact.mjs` in the target folder.

## Implemented consumers

| API | Real consumer and boundary |
| --- | --- |
| SDK v2 / `init()` | The blocking head script loads from `https://game-cdn.poki.com/scripts/v2/poki-sdk.js`. `main.tsx` awaits initialization before dynamically importing game code or reading saves. Missing/rejected SDK continues into the local playable without SDK features. |
| `gameLoadingFinished()` | Shared boot calls `gameReady` once after content and saves are ready. |
| `gameplayStart()` / `gameplayStop()` | The page session alternates native events at first trusted input, active-round, pause, visibility, result and ad boundaries. No start occurs solely because a saved round loaded. |
| `commercialBreak()` | Player-selected next round or resume, after a previous play session. No first-load ad or result-to-menu ad. No custom frequency timer. |
| `rewardedBreak()` | Explicit translated film-icon hint offer. Strict boolean success alone permits one reserved hint in the same authority/session revision. Concurrent requests, stale page ownership and failed/cancelled ads grant nothing. No coins or verified commercial entitlement are issued. |
| `movePill(0, 0)` | Positions the native pill inside the reserved 64px header before gameplay; controls leave space for its width. |
| `shareableURL()` / `getURLParam()` | Player-requested Daily URL, validated HTTPS Poki host, mode `daily` and date. Incoming links match today's canonical date only; they cannot choose another riddle or grant rewards. |

These calls follow the [HTML5 SDK contract](https://developers.poki.com/guide/sdk-html5). During native ads, the authority pauses, DOM controls become inert, actual audio/video is muted and previous mute state is restored afterward. The SDK's settlement controls resumption; visibility and user pause remain independent blockers. Ad playback is not assigned an invented timeout or rewarded optimistically.

| API | Real consumer and boundary |
| --- | --- |
| `measure()` | Stable `level` / `classic-N` or `daily-YYYY-MM-DD` / `start`, followed by one `complete` for a saved win or `fail` for a saved loss/skip. Hint offers emit `rewarded` / `hint` / `visible` and `interact`; no account identifiers, answer text or ad-playback duplicates. Events wait while paused or advertising. |

The SDK records ad playback itself. Our measures describe gameplay and offer use. [Game Events](https://developers.poki.com/guide/game-events).

| API | Real consumer and boundary |
| --- | --- |
| `getUser()` | After load, show the native username/avatar if available. Null permits guest login; rejection hides unavailable account controls. Avatar URLs must be HTTPS on Poki's CDN. |
| `login()` | Optional Settings button, capability-gated and user-invoked. Pause during authentication; reload on success so account saves initialize afresh. Cancellation returns to the current guest session. |
| Automatic cloud gamesaves | Game progress persists only in `riddle-quest:poki:save:v1`, after SDK initialization. The shared full game also keeps player preferences and its in-progress guess journal in browser storage, and clears its keys from session storage during resets. Native cloud synchronization owns logged-in save restoration. We do not key saves by mutable usernames or manually copy guest saves into another account. Browser-storage errors retain the current in-memory save and show a translated warning. Shared serialization caps saves below 60 KiB with 64 replay receipts. |

The native account feature controls availability and cloud synchronization; browser saves do not establish server identity. [Accounts and cloud gamesaves](https://developers.poki.com/guide/accounts).

## Gated and inapplicable capabilities

| Capability | Current status / prerequisite |
| --- | --- |
| `getToken()` and server verification | Not called or bundled. A real authenticated backend consumer requires the account manager's team API key, fresh token verification to obtain the stable game-scoped user ID, and approved backend network access. Keys remain server-side; tokens must not become stored identity. |
| Netlib | Not bundled. Poki's open-source beta is P2P lobby/transport infrastructure. Riddle Quest's existing server-authoritative race/economy cannot trust peer messages to award coins or decide outcomes. A future adapter must reuse shared race rules, implement approved authoritative settlement and use verified identity where necessary. Online multiplayer remains outstanding. [Netlib](https://developers.poki.com/guide/netlib). |
| AUDS | Disabled. This prototype requires a game already live on Poki, which this candidate is not. Any later player-created puzzle or asynchronous room use requires real game ID, schema limits, moderation and secret ownership. It is not used as the private save or economy authority. [AUDS](https://developers.poki.com/guide/auds). |
| Paid shop / purchases | No checkout or purchase API is invented. Existing foreign provider payments and Firebase clients are excluded from the Poki artifact. Paid commerce remains unavailable. |
| Notifications / native leaderboard / achievements | No relevant supported native contract was identified in the reviewed guides. Shared local achievements remain playable; no browser push or fabricated public leaderboard is added. |

## Artifact proof and limits

The audit binds every emitted runtime file to its SHA-256 inventory, inspects resolved modules independently of minification, checks the bootstrap imports contain only startup/SDK code, and verifies all shipped content. Only the native SDK is an external static resource; profile images come from the validated native CDN URL. Direct `fetch`, sockets, external fonts/analytics and other platforms' SDKs are rejected. No hidden host allowlist prevents play.

This proves the candidate's contents and static boundaries. Successful native SDK calls, cloud-account transitions, ad completion/failure and the exact uploaded UI must still be observed on Poki before hosted acceptance or public release can be claimed.
