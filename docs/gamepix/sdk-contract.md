# GamePix v3 contract

Official reference: [JavaScript SDK v3](https://partners.gamepix.com/sdk/doc/javascript), checked 2026-11-30. The provider's current public script is `https://integration.gamepix.com/sdk/v3/gamepix.sdk.js`. Static retrieval on that date returned 146,132 bytes with SHA-256 `8f85a290671fe65ef1c327aefaf6d2b4973a04bcc8c4e8cccb98273ec6874160`; it was not executed or bundled. The deployed CDN URL may change its contents independently of this repository.

| API | Implemented consumer |
| --- | --- |
| Manual lifecycle config; `loading`, `loaded`, `gameStart` | HTML executes the blocking SDK first. Boot reports real milestones; ready acknowledgement precedes playable input and first actual round activity. |
| `events.on` pause/resume | Idempotent authority/input/audio pause; document visibility remains an independent pause reason. |
| Synchronized `localStorage` | One known provider-specific key, successful load before writes, shared versioned save/retry gate. |
| `user.getUser`, `authChanged` | Account-change guard retires queued writes and reloads; token renewal for the same identity preserves the session. Tokens are neither stored nor sent. |
| `lang` | Shared locale resolver and English fallback. |
| `happyMoment`, `sadMoment` | Saved victories, failures and skips; no signal for an uncommitted result. |
| `ads.interstitial` | Serialized saved-result dismissal; SDK events own pause/resume; no reward grants. |

The v3 guide explicitly discourages legacy score/level/game-stop methods for new games. They remain absent. Native login/backpack, commerce, friends and multiplayer are optional and have no corresponding feature/backend in this local solo target. Reward ads remain absent without a genuine reward design. [Release scope and verification](README.md) describe the practical limits.

Source consumers: `platforms/web/gamepix/src/{main.tsx,GamePixSdkPort.ts}` and the canonical `src/gameplay/components/local/LocalGameApp.tsx`. Optional shared hooks leave other providers' behavior intact. Native storage is only accessed after SDK execution and the startup identity check. A changed identity synchronously retires the old adapter before reload; stale initial identity responses are ignored. The compact save is not shared with other platforms or represented as a server-authoritative economy.

The artifact audit is `node platforms/web/gamepix/scripts/audit-gamepix-artifact.mjs`; packaging additionally compares extracted ZIP bytes with those audited hashes. Runtime ownership allows only this target and shared game modules. GamePix is the sole external SDK; no external resource links, independent ad tag, Firebase, Sentry, direct network API, purchase flow or browser notification enters the artifact. React's documentation/schema strings and the license notice do not initiate external requests.
