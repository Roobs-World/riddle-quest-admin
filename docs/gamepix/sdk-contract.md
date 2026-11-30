# GamePix v3 API contract

Checked 2026-11-30 against the [official SDK guide](https://partners.gamepix.com/sdk/doc/javascript), [submission rules](https://partners.gamepix.com/guidelines/submission) and owner portal guide observed by the coordinator at 04:11 UTC. Game ID is `1DE8SQ`. The blocking SDK is `https://integration.gamepix.com/sdk/v3/gamepix.sdk.js`; it remains provider hosted and may change independently of this build.

| API | Actual consumer |
| --- | --- |
| Manual `loading`, awaited `loaded`, first `gameStart` | `GamePixSdkPort`, local game and `GamePixHostedGame` report readiness and actual gameplay. |
| `events.on` pause/resume | Adapter plus shared lifecycle/audio override; document visibility is an independent pause reason. Hosted input becomes inert and active race commands are refused while paused; read-only polling and cleanup remain possible. |
| Synchronized `localStorage` | Compact guest save at one known key, successful load before write; no enumeration/clear. Write errors reach shared recovery. Hosted recovery/preferences use the verified server gateway; ordinary session storage contains only transient shared UI/recovery hints, never native tokens. |
| `user.getUser`, `requestLogin`, `authChanged` | Startup identity, user-tap login, fresh token per gateway request and one fresh-token retry after 401. Tokens live only in request memory. Changed account/logout retires requests and storage owners, pauses and reloads; same-user renewal preserves the owner. |
| `lang` | All 16 existing locale packs, RTL and English fallback. Native controls have all 16 translations. |
| `happyMoment`, `sadMoment` | Local committed results and hosted authoritative completion. Optional feedback cannot change game results or award coins. |
| `ads.interstitial` | Serialized natural result boundary; native pause/resume controls audio and input. No ad completion reward. |
| `user.getFriends`, `showBackpack` | Explicit menu actions; bounded snapshots and requests. Backpack is nonmodal: no invented close callback or pause. |
| `multiplayer.updateRoom`, `leftRoom` | Server-confirmed room snapshots, current-intent ownership, joinability only for an open private room. Exit, deletion and retirement release native presence. |
| `inviteParams`, `isInstantMultiplayer`, add/remove join listener | Incoming code takes precedence; instant mode creates a server-owned private room only when ready. Every code is untrusted and server-validated. |
| `showInvite`, `joinFriend`, `inviteLink` | Explicit actions after joinable room publication. `joinFriend` success acknowledges delivery only; listener plus server admission enter the game. 409 refreshes friends. Invite links are provider HTTPS URLs and copied, not used for foreign navigation. |

The hosted app uses the canonical shared online game. Its gameplay, coins, race prizes, leaderboard, profile, deletion and retained progress are server-authoritative; native display fields and client scores cannot award anything. Guest saves remain separate. Storage read failure prevents startup rather than overwriting with defaults; write failure retains the shared retry/recovery surface. SDK absence prevents entry; guest/401 continues local play, while unavailable hosted identity refuses online operations. Backend-unconfigured and shop-unavailable states are visible.

No documented v3 native leaderboard/achievement API exists; the canonical game's earned achievements and server leaderboard remain available online. Legacy score/level/stop methods stay absent. Reward ads are not called because there is no approved genuine rewarded product. Native commerce is an activation gate: no v3 billing method is invented, no external Stripe checkout is exposed, and no client-side grant exists. The submission rules allow GamePix/Xsolla SDKs only; this browser contains no Firebase or other provider SDK.

The exact artifact audit requires native and hosted modules, shared audio/input consumers, all content, fixed native-proof fetch paths and only React/React DOM/Scheduler/Three/Zod runtime packages. Third-party licence/schema/shader-reference strings are nonoperational documentation, not requests. Only the GamePix CDN script and a configured owned gateway may be external runtime URLs. Server source and secrets remain outside the browser artifact.

These are source/build assertions. Real native-token acceptance, room routing, ad serving, account changes, browser/device behavior, review and publication require the [release gates](README.md).
