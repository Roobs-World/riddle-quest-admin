# Source-only platform backend union

This branch, `backend/platform-integrations`, combines reviewed Web, GamePix, Discord, CrazyGames and Game Jolt server integrations on pinned main `b5a942a6ac137a087122bb7f7891fe4b3f0cc04a`. It contains no frontend artifact, credentials or enabled provider configuration. No deployment, account/configuration change, scheduled execution or endpoint deletion was performed.

The [machine-readable inventory](platform-integration-union.json) pins all five source commits, the 103 baseline export names and 31 additions. Provider server files are copied byte for byte from those reviewed sources; Web receives only an additional CommonJS package boundary. Existing Jest, Facebook, Reddit, Yahoo and Android provider server files remain byte-identical to baseline. Source preservation is not proof that baseline matches every live revision.

## Combined boundaries

The union preserves fixed provider identity namespaces, exact generation checks and the existing account-operation lease around callable execution. Web, CrazyGames and Game Jolt claims checks now run inside that same lease; Discord additionally checks the active provider/profile binding there. Deletion still bypasses only the normal operation lease so its dedicated fence/drain process can run. Discord's deletion retries validate claims without demanding an active identity that deletion has already fenced.

Discord generic live join, direct challenge send, recorded invite reservation and challenge publication stay denied; its dedicated native entry verifies Bot membership before canonical private-room admission. Game Jolt generic account deletion stays denied so it cannot bypass native cloud cleanup. Web keeps its fresh-nonce deletion/recreation proof and Stripe retirement protocol; Game Jolt keeps its native proof fingerprint/verification epoch. GamePix retains its fixed native-JWT gateway, binding/generation preconditions and fresh-proof recovery limited to an already-fenced deletion.

Race provider enums, candidate UID patterns, calibration/offer schemas and experiment limits now accept all nine actual namespaces (including the four existing ones). Profile masks include all required provider fields. History and username-invitation support retain each branch's explicit scope; Discord does not gain generic history/invitation capabilities from the other providers. New non-push providers create inbox receipts without invoking another provider's delivery API.

CrazyGames adds its reviewed RTDB presence rules, commerce indexes and rate-limit TTL declaration, guarded reward funding, commerce anonymization and optional provider room projection. The optional room field is emitted only for CrazyGames; existing client wire shapes remain unchanged. Discord cleanup additionally covers owned Activity rooms and queued commerce events. No provider can choose another provider's account, pool or economic grant.

## Verification

Run with installed Node 22 and dependencies; no dependency installation or test suite is required:

```sh
node scripts/audit-platform-layout.mjs
node firebase-functions/scripts/build/audit-directory-layout.js
cd firebase-functions
node scripts/build/prepare-deploy.js
node scripts/build/audit-module-cycles.mjs
node ../node_modules/@typescript/native/bin/tsc -p tsconfig.json
node scripts/build/audit-deployment-artifact.js
node ../scripts/audit-function-capacity.mjs --built
node scripts/build/audit-platform-integration-union.js
```

For a fresh build, remove only generated `firebase-functions/lib` before compilation. The focused union audit verifies exact imported source, retained baseline provider files, 134 compiled endpoints and the shared deletion secret binding. Its `--json` option emits endpoint names, regions, trigger classes and secret **names**, never secret values. Capacity source inspection now includes all provider server roots. No Jest or other frontend build is part of this command chain.

## Deployment blockers and preservation

Read-only GCP metadata at 2026-11-30 04:47:47 UTC found 152 ACTIVE Node 22 instances across 108 distinct names. All 103 baseline names exist remotely; none of the 31 additions was deployed. These five deployed legacy names are absent from this source and must remain untouched pending separate reconciliation:

- `blockLiveRaceOpponent`
- `listLiveRaceHistoryPage`
- `reportLiveRaceOpponent`
- `sendAndroidDailyReminders`
- `setLiveRacePushSubscription`

Use an explicitly reviewed endpoint list for any later deployment. A blanket Functions deploy with accepted deletion or force would not establish preservation. Capture existing revisions, regions and nonsecret configuration metadata and reconcile source/deployed drift before replacing shared endpoints. Keep zero warm instances and externally managed limits intact.

The Facebook branch's historical `docs/facebook/evidence/facebook-deployed-source-comparison-2026-11-27.*` records actual compiled-source drift, including subscriber ad suppression; the current `facebook`/`reddit` branches also contain expired-public-search bot recovery not in this pinned baseline. This unit intentionally preserves baseline behavior and does not silently incorporate those separate changes, older branch deletions or hosting configuration. Review narrowly before any shared live replacement.

Shared `deleteAccount` now binds **both `FACEBOOK_UID_SECRET` and `WEB_STRIPE_SECRET_KEY`**. The real Stripe secret must exist before deploying that replacement even if checkout is disabled; no dummy value is supplied. A provider-specific deletion split would require separate review. New endpoint secrets and environments are documented in their pinned provider runbooks. Before activation, configure actual provider assertions/origins, Firebase/App Check signing permissions where required, canonical content/rollout/match policy, and approved billing/webhook contracts.

Retention remains a deployment gate: CrazyGames declares `crazyGamesIdentityRateLimits.expiresAt`; Web requires TTL on `webIdentityChallenges.expiresAt` and `webIdentityRateLimits.expiresAt`; GamePix requires TTL on `gamePixRateLimits.expiresAt`. Discord's bounded cleanup scheduler covers its ephemeral collections. Permanent provider tombstones and financial receipts/debt are not temporary cleanup data. No live TTL, rules, index, scheduler or secret was changed by this unit.
