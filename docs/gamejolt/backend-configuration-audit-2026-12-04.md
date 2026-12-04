# Game Jolt shared-backend configuration audit

Status: **prepared, not applied**. This audit makes no deployment, secret, IAM, provider-review or publication change. Execution remains held until the private preview upload and exact iframe-origin observation unblock the release.

The live inventory was read at **13:08 UTC on 4 December 2026**. The 48 pinned source archives and Cloud Run revisions were verified by **13:11 UTC**. The [sanitized evidence](evidence/backend-configuration-audit-2026-12-04.json) records each exact resource name, revision, source generation, build, image digest and preservation fingerprint.

## Finding and minimum scope

The live backend already contains the Game Jolt race-admission code. **Twenty-four callable names, each deployed in `us-central1` and `europe-west1`, lack the non-secret `GAMEJOLT_GAME_ID`.** All 48 instances are `ACTIVE`, and their Cloud Run revisions are ready. Each has 44 runtime environment keys and no secret bindings.

For a valid Game Jolt account, shared admission calls `assertGameJoltRaceAccount`, which calls `gameJoltConfiguredGameId`. That function requires `GAMEJOLT_GAME_ID`; its absence fails closed. Non-Game-Jolt UIDs return before that read. The public game ID **`1124209`** was observed in the authenticated provider dashboard and recorded in the [activation preparation evidence](evidence/activation-preparation-2026-12-04.json).

The minimum proposed change is to add that one public environment key to these 48 existing instances. Shared callables do not need the Game Jolt origins, Firebase app ID, UID secret or private-key bindings for this admission check.

| Callable name | Regions |
| --- | --- |
| `getRaceAccess` | `us-central1`, `europe-west1` |
| `findRaceMatch` | `us-central1`, `europe-west1` |
| `recordRaceAnalytics` | `us-central1`, `europe-west1` |
| `listRaceCategories` | `us-central1`, `europe-west1` |
| `startRaceRun` | `us-central1`, `europe-west1` |
| `readyRaceRun` | `us-central1`, `europe-west1` |
| `submitRaceGuess` | `us-central1`, `europe-west1` |
| `skipRaceRiddle` | `us-central1`, `europe-west1` |
| `resumeRaceRun` | `us-central1`, `europe-west1` |
| `abandonRaceRun` | `us-central1`, `europe-west1` |
| `publishRaceChallenge` | `us-central1`, `europe-west1` |
| `reserveRaceInvite` | `us-central1`, `europe-west1` |
| `getRaceChallenge` | `us-central1`, `europe-west1` |
| `getRaceOutcome` | `us-central1`, `europe-west1` |
| `listRaceInbox` | `us-central1`, `europe-west1` |
| `getRaceEntry` | `us-central1`, `europe-west1` |
| `cancelRaceInvite` | `us-central1`, `europe-west1` |
| `listLiveRaceHistory` | `us-central1`, `europe-west1` |
| `joinLiveRace` | `us-central1`, `europe-west1` |
| `retireLiveRaceJoin` | `us-central1`, `europe-west1` |
| `updateLiveRace` | `us-central1`, `europe-west1` |
| `getLiveRaceChallenge` | `us-central1`, `europe-west1` |
| `sendLiveRaceChallenge` | `us-central1`, `europe-west1` |
| `listLiveRaceChallenges` | `us-central1`, `europe-west1` |

The common Sentry callable wrapper checks Game Jolt claims without reading the configured game ID. Importing it does not make every callable a consumer. `requestRaceHint` and `confirmLiveGuessReceipt` use rollout evaluation directly. `deleteAccount` rejects Game Jolt deletion with native-flow instructions after claims validation. Provider-bound Discord/Reddit paths cannot supply a verified Game Jolt UID. These functions are excluded.

## Preserve the newer deployed source

All 48 source archives were downloaded using their observed, pinned object generations. They have identical SHA256:

`f92b3e9aefbdef2975513f36cca9867094e4c987f8e461a9e932cc813e055b3a`

Their deployment source label is `7a3a4fe77bf67fc07ef8a460437868ddfadf41e6`. The region-specific image digests and build IDs are recorded per instance in the evidence.

Seven inspected dependency modules match the compiled staging checkout at `513774f42ff0e6ed6c58ca5b469b72cb61be28e7`: Game Jolt config and identity, `sentryHandlers`, `raceRollout`, `raceCallables`, `raceLiveCallables`, and `raceLiveHistory`. The deployed `raceLiveService` is newer: expired public-search recovery creates and publishes a bot fallback. Its Game Jolt account check is unchanged. Redeploying the older staging union over these functions would replace that newer behavior.

The actual deployed archive confirms only three shared Game Jolt account-read sites: `raceRollout.js:73`, `raceLiveHistory.js:33`, and `raceLiveService.js:94`. Their transitive callers produce the 24-name set above.

## Configuration-only request

Use the official [Cloud Functions v2 PATCH method](https://docs.cloud.google.com/functions/docs/reference/rest/v2/projects.locations.functions/patch), with the field mask:

`serviceConfig.environmentVariables`

The body contains the exact function name and its **fresh complete current runtime environment map plus `GAMEJOLT_GAME_ID=1124209`**. It contains no `buildConfig`, source, secret, label, IAM, ingress, service-account or trigger fields. The API defines runtime environment variables separately from build configuration and secret bindings in [ServiceConfig](https://docs.cloud.google.com/functions/docs/reference/rest/v2/projects.locations.functions#ServiceConfig).

The existing map must be preserved per instance, including function-specific generated fields. Do not replace it with the staged dotenv file, and do not set a shared map across all functions. Private previous maps, proposed request bodies and rollback bodies have been prepared locally in a mode-0700 directory, with mode-0600 files. Public evidence contains fingerprints and the one public key/value delta only.

The [gcloud deploy reference](https://docs.cloud.google.com/sdk/gcloud/reference/functions/deploy) documents additive `--update-env-vars`, but that command also handles source deployment. Installed Google Cloud CLI snap revision 525, `functions/v2/deploy/command.py` lines 296–322, skips source selection without `--source` only for `repoSource`. These live functions use `storageSource`, so that code falls through to uploading the current directory. **The broad deploy CLI route is excluded from this plan.**

## Preconditions, readback and rollback

1. Clear the private-preview release gate first. Coordinate against simultaneous backend deployments.
2. Before changing any named instance, re-fetch its Function and current Cloud Run revision. Require `ACTIVE`/Ready and the recorded update time, revision, runtime-environment hash, source provenance, source archive, build configuration, image digest, secret bindings/volumes, labels, trigger and other service configuration. Any drift requires a new review from current live state.
3. Require `GAMEJOLT_GAME_ID` to remain absent. Generate the request from the fresh map and confirm exactly one added key, no changed existing keys and no removed keys. Apply only the runtime-environment field mask.
4. Wait for the returned operation to finish successfully. Re-fetch the Function and Cloud Run revision. Require `ACTIVE`/Ready, the expected full environment hash and exactly the approved key delta. Require source, build, image, secrets and other configuration to remain unchanged. A new service revision and update time are expected; these do not establish gameplay success.
5. If rollback is needed, use the same environment-only mask with that instance's private previous map. First require its current map to equal the planned post-change map and its preservation fingerprints to remain valid. If other changes occurred, reconcile them before rollback. Never revert source or secrets as part of this change.

The two new endpoints, `exchangeGameJoltIdentity` and `gameJoltNative`, remain a separate release unit. They need the exact iframe origin, dedicated Firebase app configuration and the two existing Game Jolt secret bindings. This audit neither creates nor deploys them. Configuration readback is also separate from observing provider-hosted authentication, race behavior or public publication.

No tests or browser harnesses were run. No private environment values or secret values are included in the committed evidence.
