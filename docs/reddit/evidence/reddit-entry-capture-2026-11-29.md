# Reddit entry capture and release-tooling repair — 29 November 2026

At **11:14:50.223 UTC**, the official Devvit API confirmed private version
**0.0.1.29** READY and actively installed in `riddle_quest_dev`. The normalized
`roobsworld.com` request remained PENDING, last updated **04:06:29.806 UTC**;
the old Cloud Functions host remained denied. No new upload or publication was
performed in this follow-up.

## Corrected capture and validation commands

The documented stdin capture command failed before parsing input:

```text
printf '{}\n' | pnpm --filter @riddle-quest/reddit-app capture:contract auth -
TypeError [ERR_INVALID_ARG_TYPE]: The "path" argument ... Received type number (0)
```

`fs/promises.readFile` does not accept numeric descriptor 0. Capture now consumes
standard input or the named file as a bounded stream, rejecting more than
256 KiB before JSON parsing. Malformed stdin reaches the intended
`invalid-reddit-fixture-json` rejection. The actual observed entry projections
below successfully passed through the repaired stdin command.

The new `validate:release-contracts` command reads `devvit.json` and checks the
private receipt directory with the same canonical capability selector used by
publication. It requires auth, post-entry and realtime for this deployment.
Legacy all-six validation remains available. Syntax and whitespace checks pass;
no test suite was run. These tooling changes do not alter the installed runtime.

## Actual host-entry observation

Desktop Chrome opened the existing [canonical game post](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/).
The inline version 29 frame displayed Play. One normal Play action opened its
expanded game frame; startup then displayed the existing connection error.

Only these fields were selected from the provider-supplied iframe `name`
attribute, inside the browser before any output or retention:

- `postData.splash.entry`
- `viewMode`
- `webViewClientData.appConfig.entrypoints.default`
- `webViewClientData.appConfig.entrypoints.game`

The observed entry was `default`; `viewMode` changed from **1** at
**11:19:53.291 UTC** to **2** at **11:20:03.121 UTC**. The two entrypoint URLs
were the observed version 29 `/splash.html` and `/game.html` paths under
`https://riddle-quest-jkd778-0-0-1-29-webview.devvit.net`. URL queries were
excluded. Signed context, tokens and identity/session/profile fields were never
returned or retained by this capture.

The input digest covers the JSON serialization of each observed safe projection,
**not** the complete signed bootstrap context. This is limited host-entry
evidence, not authenticated/referral/gameplay or realtime acceptance. No SDK
event, subscription, session or payload was injected.

| Private fixture | Observed at UTC | Sanitized at UTC | Input SHA-256 |
| --- | --- | --- | --- |
| `post-entry-inline-0.0.1.29.json` | 11:19:53.291 | 11:20:39.748 | `a8455bea59e81d02147bd9a9d8cf53defe8affb98ae6f7e7c8a75b8f0ee054a9` |
| `post-entry-expanded-0.0.1.29.json` | 11:20:03.121 | 11:20:39.769 | `adcd10e999b721c97e72f86b584f298e1bb3b2ecb9eef014e609b2e76961df35` |

Both sanitized fixtures remain in
`platforms/web/reddit/build/.reddit-release-receipts/contracts/`. Their companion
`post-entry-provenance-0.0.1.29.json` in the parent directory records method,
version, canonical post, exact times and limits. Validation of the post-entry
subset passes with two files and one type. Active release validation correctly
reports `missing-reddit-contract-fixtures:auth,realtime`.

The capture tool validates wrapper structure, size, redaction and provenance
fields; it has no per-type provider payload schema. Its pass must not be used
as proof of provider success. Authentication still needs a real successful
signed-in session, and realtime needs actual gameplay-derived subscription and
delivery. Full hosted role/device acceptance and Reddit's domain decision remain
outstanding. The existing post was left open after closing the game dialog.
