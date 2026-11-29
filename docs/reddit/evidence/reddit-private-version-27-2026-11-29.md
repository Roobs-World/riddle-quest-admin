# Reddit private deployment 0.0.1.27 — 29 November 2026

The owner requested a fresh deployment from the `reddit` branch. Version
**0.0.1.27** uploaded successfully, reached READY/private, and replaced version
26 in `r/riddle_quest_dev`. The existing [game post](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/)
now serves version 27. No replacement post was created.

## Artifact and installation

| Binding | Value |
| --- | --- |
| Source commit | `f37aa2bfd9217e96553a22cd3aba0408772f7db2` |
| ZIP SHA-256 | `26e83b8408711c4fecdd8877355aa56ca83664f152ebfafe75d7d44d91e3dbaf` |
| ZIP size / entries | 3,289,039 bytes / 440 |
| Provider version ID | `7b1756f4-6d43-451f-8b47-399ba4e391d6` |
| Installation ID | `bcf45ba7-96e4-4e0e-97e4-89b769d1b38b` |
| Server SHA-256 | `50e6e5ffb68ea6ee497a569a492d8e2767fd6de0098a58af9e24d5191b951e00` |
| Client manifest SHA-256 | `18fdfb1accfdb477eeade87b43cf72ab845b48de83a8eb2f392e68222546154b` |
| Accepted receipt SHA-256 | `4b9817dac64ab85b66f692a698b6b63fc112d14ad9dfbe26adbfc9528845174e` |

The clean-source `pnpm release:reddit` build passed type checks, isolated client
audit, package validation and immutable archive creation. The client contains
430 regular files, 3.97 MB total and 0.65 MB initial resources. The package
contract passed with 431 regular files and 7.67 MiB. No test suite was run for
this deployment.

The guarded `release:upload` completed at **10:42:29.146 UTC**. The pinned
Devvit 0.15.4 CLI then installed the exact version using
`devvit install riddle_quest_dev riddle-quest@0.0.1.27`.

Before installation, the canonical post's observed frame was
`https://riddle-quest-jkd778-0-0-1-26-webview.devvit.net/splash.html`
at **10:42:03.398 UTC**. After installation and an ordinary page reload, the
same post displayed its Riddle Quest splash and Play button with frame
`https://riddle-quest-jkd778-0-0-1-27-webview.devvit.net/splash.html`
at **10:44:45.357 UTC**. Only query-free host observations are retained.

The guarded remote verifier accepted the deployment at **10:45:34.653 UTC**.
It verified the exact active installation, provider server bytes, and all
**430 hosted client files**, including the CLI's normal HTML transformation.
The media-registry signatures are supplemental evidence. A separate provider
readback at **10:45:36.808 UTC** confirmed READY/private and the same active
version and installation IDs.

The immutable candidate, upload attempt/outcome, host observation and accepted
`transport-verified-0.0.1.27.json` remain under
`platforms/web/reddit/build/.reddit-release-receipts/`. Build, upload and remote
verification logs remain in `/tmp/rq-reddit-release-2026-11-29-f37aa2bfd.log`,
`/tmp/rq-reddit-upload-0.0.1.27-2026-11-29.log`, and
`/tmp/rq-reddit-verify-0.0.1.27-2026-11-29.log`.

## Release limits

The same provider readback still reports `roobsworld.com` **PENDING**, last
updated **04:06:29.806 UTC**. The configured hostname is `www.roobsworld.com`;
the request is reported under the apex domain. The older Cloud Functions host
remains denied. No approval is inferred from a successful private upload.

The server and client hashes match version 26: intervening source changes were
documentation only. This deployment does not fix or retest the earlier
[session gateway HTTP 502 failure](reddit-startup-diagnosis-2026-11-29.md).
No gameplay, physical-device, signed-forwarding or public-release pass is
claimed. Domain approval, successful hosted acceptance and the other public
release gates remain outstanding. The existing backend, credentials and
network protections were preserved; payments and notifications remain disabled.
