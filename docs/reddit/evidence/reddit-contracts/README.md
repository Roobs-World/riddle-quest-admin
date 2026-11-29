# Reddit hosted contract evidence

Capture actual provider JSON without retaining raw credentials or account data:

```sh
pnpm --filter @riddle-quest/reddit-app capture:contract <type> -
```

The command accepts standard input or a file path, limits raw input to 256 KiB,
and emits sanitized JSON with its capture time and input digest. Never store raw
payloads, Reddit IDs, credentials, cookies, signatures, tokens, usernames,
avatar URLs or payment records here.

During release, retain sanitized fixtures in
`platforms/web/reddit/build/.reddit-release-receipts/contracts/` so collecting
evidence does not change the reviewed source commit. Copy the sanitized evidence
here after release completes.

Validate the current deployment's required contracts with:

```sh
pnpm --filter @riddle-quest/reddit-app validate:release-contracts
```

This reads `devvit.json` and uses the same capability selector as guarded
publication. The current free-play manifest requires `auth`, `post-entry` and
`realtime`. Payment/refund contracts apply only when payments are enabled;
notification contracts apply only when that permission or a notification trigger
is enabled. The legacy `validate:contracts` command still validates all six
types in this public evidence directory.

Validation checks fixture structure, provenance fields, redaction and coverage;
it does not prove a successful provider journey. Capture real events and retain
their version, observation method and limitations. A failed session, copied
source constant or synthetic event cannot establish authenticated or realtime
acceptance. Limited host-entry observations do not establish referral or
signed-in gameplay. See the [29 November entry capture](../reddit-entry-capture-2026-11-29.md).
