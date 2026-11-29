# Facebook web host — Testing version 26, 29 November 2026

Candidate: Riddle Quest app `1748953042991569`, Testing **26**, bundle `28955429127490009`, source `1ff797a802fbdde0e2743ca3c6b940db86b58444`. The [exact acceptance record](facebook-testing-version-26-2026-11-29.json) binds the upload and all 421 served runtime files. These observations concern the **WEB** submission target, without requiring a phone. The public acceptance JSON supplements the earlier immutable private receipt with this later hosted evidence; its private-receipt hash does not cover that augmentation.

## Page-profile launch gate and recovery

At **00:26:59 UTC**, Chrome displayed “Riddle Quest is not available due to a pending application configuration action” at the game route, with zero iframes. Its account menu showed the Riddle Quest Page as the selected profile. Switching through Facebook's normal account menu to the available personal profile cleared this error. At **00:28:57 UTC**, the exact version 26 shield frame loaded. No app configuration, permission, publication or review action changed. This controlled profile change explains this session's access recovery; the generic error text does not identify a universal configuration fault.

Read-only Meta checks at **00:28:05 UTC** separately reported development mode, no restriction flag and no compliance required actions/violations. BASIC app-role access remained granted while advanced access was absent. General review fields remained contradictory: status said no pending submission, requirements refused another submission because one was in review, and history was empty. Those observations do not establish review completion or public availability.

## Narrow native web acceptance

- The game reached welcome and **Let's Play** without Retry. At **00:29:51.863 UTC**, its own document path contained bundle `28955429127490009`; SDK **8.0**, platform **WEB**, 49 advertised APIs. Gameplay restored **1,610 coins** and the PEACOCK clue, unpaused.
- Multiplayer displayed Play/Activity and integrated Find opponent/Play with friends controls. No tournament tab or separate Play on Facebook disclosure appeared.
- Play with friends opened Meta's native chooser. It was closed without selecting a person or pressing a send/play target. At **00:30:27.160 UTC**, all game controls were enabled again, tabs were Play/Activity, and no alert was present. No private seat or social delivery was tested or claimed.
- Settings **Quit game** was pressed at approximately **00:30:43 UTC**. At **00:31:02.340 UTC**, the host was `/gaming/play/`, with **zero game iframes** and one total iframe. The owned Chrome game tab was closed. Pre-existing Chrome tabs were preserved; the personal profile remains selected for further developer-role testing.
- The separately owned Firefox dashboard tab was closed and its original blank tab preserved. No dashboard settings were changed. A Web hosting navigation click was blocked by an overlapping element; this check does not add a dashboard processing/Production observation to the API/file evidence.

This run did not reproduce the timing-specific pre-admission bug on Meta, test a real context invitation delivery or matchmaking group, exercise payments, delete an account, change consent, award new progress, or establish full lifecycle/ad/host acceptance. The [local regression record](facebook-web-social-admission-2026-11-29.md) covers the controlled cancellation and explicit-send cases separately. Version 25's startup observations remain historical; one successful version 26 launch does not identify their cause.

## Private evidence

Full snapshots remain private because native chooser and account menus contain personal information. Sanitized observations under `/tmp/`:

| Receipt | SHA-256 |
| --- | --- |
| `rq-facebook-web-host-gate-version-26-2026-11-29.json` | `61426efe40b401b01041e4a1dd8069a002f85180d368f75c27ad2665d9b699a0` |
| `rq-facebook-v26-web-ready-2026-11-29.json` | `1aa8b3d316f564fe1ba7e215b5219b8abd787e36b06dc9e21942df1c67a758bb` |
| `rq-facebook-v26-web-chooser-cancelled-2026-11-29.json` | `1f47bf7c352fc4b0b845e3112e6447aad51f424a3530810e5b3087af01f0e893` |
| `rq-facebook-v26-web-quit-final-2026-11-29.json` | `4539e6fbb21130cd8a24a673198bf7af3ead1cc98a4b22fdccfcfbe893cb469d` |
| `rq-facebook-web-launch-gates-2026-11-29.json` | `7df9215824a107af2e7c684733d03a47f3bd9409c15bee115d3d96e214350ef4` |
