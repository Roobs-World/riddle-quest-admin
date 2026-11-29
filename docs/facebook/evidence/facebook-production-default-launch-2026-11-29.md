# Facebook default Production launch — 29 November 2026

The normal link `https://fb.gg/play/1748953042991569` routed the existing authenticated Chrome session to version **29**, bundle **30115973488010814**, and restored **1,670 coins** with the BUTTON clue. No forced `game_url` or version query was supplied.

The actual game frame path was `/instant-bundle/2143220529953108/30115973488010814/index.html`. The host-generated runtime URL explicitly contained version `29`; its query data is omitted from this evidence.

| Observation | UTC time |
| --- | --- |
| Default route identified the exact version and bundle; Loading 100% visible | 02:44:33.071 |
| One normal page reload | 02:44:49.726 |
| Let's Play appeared; exact runtime identity reconfirmed | 02:45:19.455 |
| Classic restored 1,670 coins, the BUTTON clue and an empty answer board | 02:45:25.304 |
| Normal Settings / Quit game completed; `/gaming/play/` had no game player or bundle frame | 02:45:45.784 |

The restored state matched the [phone save acceptance](facebook-android-web-version-29-2026-11-29.json). No answer was entered, submitted or advanced. No social recipient UI, ad, purchase, notification setting or security control was opened or changed. The owned tab was closed and preexisting tabs were preserved.

Startup required further waiting after a normal reload. This check does not establish whether that reload was necessary or diagnose the delay, and it does not accept a clean first-load launch without reload. The default route was verified in the authenticated owner session; public discovery, review approval and access by non-role accounts are separate checks.

The [JSON evidence](facebook-production-default-launch-2026-11-29.json) records the bounded observations. This is a sanitized UI transcription, not a provider deployment receipt or a repeated full acceptance suite.
