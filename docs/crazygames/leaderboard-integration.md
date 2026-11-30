# CrazyGames leaderboard integration

The branch contains a native SDK score consumer, disabled until CrazyGames enables
its invitation-only leaderboard for this game. No leaderboard game ID or key has
been issued or inferred. This is source support, not hosted acceptance.

`crazyGamesLeaderboard.ts` consumes saved wins from the local game authority. It
submits the player's absolute `totalWins` as POINTS, descending, non-incremental,
in the range 1–1,000,000,000. The portal guide should read: **Solve riddles to
increase your win total**. It does not submit restored saves, losses, skipped
riddles, guests or offline sessions. A later saved win can include earlier wins.
The provider owns weekly season resets; this metric intentionally represents the
player's lifetime win total when they next complete a riddle that season.

Submissions are serialized. While one is in flight, the newest higher total is
retained for the next opportunity after the configured cooldown. Each payload
uses the official AES-GCM format: a fresh 12-byte IV followed by encrypted decimal
score and authentication tag, encoded as base64. The call is
`SDK.user.submitScore({score, encryptedScore})`. Retirement discards queued totals,
cancels the timer and prevents an encryption result from being submitted by a
previous account session. An already-dispatched native request belongs to the
provider; native account binding must still be checked in the hosted preview.

The SDK intentionally returns success even when backend validation rejects a
score. The game makes no rank-acceptance claim. Client encryption follows the
provider protocol but does not turn this local game into a trusted score server.
There are no cash prizes or economy grants tied to scores.

## Activate after the provider enables the feature

1. Configure the single leaderboard in the real game record with the metric,
   range, sorting and non-incremental semantics above. Set its cooldown to match
   `leaderboard.config.json` (10 seconds by default).
2. Set `gameId` to the ID shown for that game and `clientEncryptionKey` to the
   32-byte base64 **client encryption key** configured in that same leaderboard.
   This key is intended for the browser bundle. Never use the server API key.
3. Save a dated JSON record under `docs/crazygames/evidence/` with
   `status: "provider-enabled"`, ISO `verifiedAt`, `gameId`,
   `clientEncryptionKeySha256` (SHA-256 of the decoded 32 key bytes), and every
   score-contract field from the configuration: `metric`, `scoreLabel`,
   `scoreSorting`, `isIncremental`, `minValue`, `maxValue`, `cooldownSeconds`.
   Record the actual provider observation; creating this file is not activation.
4. Set `activationEvidence` to that repository-relative path and `enabled: true`.
   The build rejects missing or mismatched configuration and evidence.
5. Build/package a new clean commit. Upload the new `build/dist` folder and check
   actual score submissions and account switching in CrazyGames' preview tool.

With `enabled: false`, game ID, key and activation evidence must all remain null.
The disabled build excludes leaderboard request code from its emitted runtime.

Official contracts checked 30 November 2026:

- [Availability and portal configuration](https://docs.crazygames.com/sdk/leaderboards/)
- [SDK encryption and submission](https://docs.crazygames.com/sdk/leaderboards-client/)
- [Server submission alternative](https://docs.crazygames.com/sdk/leaderboards-api/)
