# Reddit private deployment 0.0.1.29 — 29 November 2026

Version **0.0.1.29** is READY/private and installed in `r/riddle_quest_dev`.
The existing [game post](https://www.reddit.com/r/riddle_quest_dev/comments/1wita80/play_riddle_quest/)
serves the new splash. Exact remote verification accepted its server and all
430 client files at **11:07:07.922 UTC**. Public release remains blocked.

## Startup cause

The ordinary launch still displays “Could not connect.” The official Devvit
server log at **11:06:21.293 UTC** records:

```json
{"event":"rq-reddit-startup","runtime":"server","phase":"session","status":502,"category":"gateway-unavailable","gateway":{"source":"transport","stage":"fetch","cause":"domain-not-allowed"}}
```

This closed category is derived from the thrown fetch error, without retaining
its raw message. The request fails before an HTTP response is returned. At
**11:07:06.956 UTC**, the official app API still reported the normalized
`roobsworld.com` request as **PENDING**, last updated **04:06:29.806 UTC**. The
configured destination is `www.roobsworld.com`; the former Cloud Functions host
remains denied. The failure is consistent with the required host not being
allow-listed. The local code cannot grant Reddit's approval.

An earlier invalid-assertion probe reached the first-party proxy and Firebase
validator and returned HTTP 401 `invalid-request`, before account or replay
record mutation. It established proxy-to-Firebase reachability, not a successful
Reddit session. See the [full diagnosis](reddit-startup-diagnosis-2026-11-29.md).

## Changes and validation

- Corrected the hosted release validator to require the four current Reddit
  gateway exports. It no longer requires the intentionally retired profile
  retention scheduler. Active function, rules, role, device, approval and
  artifact checks remain intact.
- Added bounded server-only diagnostic categories to distinguish outbound
  transport failures from received upstream responses. Metadata stays in a
  WeakMap and out of browser response objects; raw messages, URLs, headers,
  assertions, bodies and player identifiers are not logged.
- Build, type checks, client isolation audit and package contract passed. The
  client remains 430 files / 3.97 MB with 0.65 MB initial resources. The complete
  package contract reports 431 regular files / 7.67 MiB. Static syntax, JSON,
  tracker and whitespace checks passed. No test suite was run.

A final source-only import correction adds the `.ts` extension required when
Node directly loads the diagnostics module. The import check and server rebuild
pass; the rebuilt server SHA-256 is identical to the deployed value below.
This and the subsequent evidence documentation do not change hosted bytes.

No Firebase deployment, credential change, network bypass, duplicate game post,
or public publication was performed. No gameplay or physical-device pass is
claimed. Private version 28 was an intermediate diagnostic build; its retained
receipt and observed failure are documented in the diagnosis.

## Exact deployment bindings

| Binding | Value |
| --- | --- |
| Source commit | `59ec27b4a4f496e6800d2971573bf359770aa5a9` |
| ZIP SHA-256 | `e12c010a85a54b7fcaa3d6aa0bc130428b1aa05218ca0a4601f98c665688907b` |
| ZIP size / entries | 3,289,844 bytes / 440 |
| Provider version ID | `9f1d9c6d-67e9-48f2-8678-86259c2d4701` |
| Installation ID | `bcf45ba7-96e4-4e0e-97e4-89b769d1b38b` |
| Server SHA-256 | `5487084fa1391cb828e069f10bdac79733e15dabdf2b031525dc65510357fda8` |
| Client manifest SHA-256 | `18fdfb1accfdb477eeade87b43cf72ab845b48de83a8eb2f392e68222546154b` |
| Accepted receipt SHA-256 | `157ba9f3ee21190c692a9733fd8ed98f1902ad232791d8f3dc197484f472e886` |

At **11:06:14.177 UTC**, the canonical post's observed frame was
`https://riddle-quest-jkd778-0-0-1-29-webview.devvit.net/splash.html`.
The prior version 28 frame on the same post was observed at **11:02:47.539 UTC**.
The verifier confirmed the exact active installation at **11:06:39.772 UTC**
before comparing hosted bytes. Receipts and the immutable candidate remain
under `platforms/web/reddit/build/.reddit-release-receipts/`. Build, upload,
installation, verification and bounded startup logs are retained privately as
`/tmp/rq-reddit-*-29-2026-11-29.*`.

## Remaining release requirements

The read-only public-acceptance check fails with
`reddit-contract-fixtures-missing`. Real auth, post-entry and realtime contracts
and an artifact-bound hosted evidence manifest are absent. Domain approval,
successful startup and active journeys, remaining role/device acceptance
(including physical iOS), and the required deployment/policy/security records
must be completed before guarded stable publication. Disabled payments and
notifications are already excluded from the active-capability requirements.
No missing evidence was synthesized or marked passed.
