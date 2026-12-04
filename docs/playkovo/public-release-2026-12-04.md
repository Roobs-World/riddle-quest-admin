# PlayKovo public release — 4 December 2026

Riddle Quest is publicly available at [playkovo.com/games/riddle-quest](https://playkovo.com/games/riddle-quest). PlayKovo's approval email arrived at **17:43:04 UTC on 4 December 2026**. At approximately **18:10 UTC**, the root release coordinator observed **Live** and **Live on PlayKovo** in the authenticated dashboard, then opened the public listing. The listing displayed a **Log in** link, the correct title and Roobs World attribution, and the actual game's onboarding inside its player iframe.

This completes the review/publication step for the [existing submission](review-submission-2026-12-04.md). No replacement build, upload or duplicate submission was made. The dashboard's retained **Nov 30, 2026** date is the original draft date; it is not the observed submission, approval or public verification time.

## Exact hosted artifact

The approved package is the dedicated PlayKovo SDK build from source `cf71a88c4896ab1b815ceae89a1bea7e1b8dda00`, ZIP SHA-256 `b66a26e3f349e0636be94898829689fb6b2d5add05f172dad158a84080d084e7`, **3,575,112 bytes / 412 files**. The local ZIP and every archived file were rechecked against its sealed manifest.

Between **18:12:11 and 18:12:53 UTC**, an independent read-only comparison fetched each of the 412 archive paths from the public [hosted game directory](https://playkovo-cdn.com/hosted-games/games/submissions-b79303f2-c1c6-4c12-8353-5799736a4110-riddle-quest/20261202074354644-e70241d7-7e3c-4012-915f-e954dc173da8/index.html), without credentials or cookies. All **412 returned HTTP 200**. All **411 non-index files matched the sealed ZIP byte for byte**, including every JavaScript, CSS and content asset.

PlayKovo transforms `index.html`. The hosted index has SHA-256 `531299c5b395c55c793ed7e415ac062b87620bc50747e279688764019e1ea949`; the archive index has `c9a3fd78e8bfe0481a126c769bcd05e15ba31cc9645950cef5a4c1f55c004aac`. The provider prepends a visibility/audio shim and a height-fix style and serializes the HTML. Original external script sources and stylesheet links remain unchanged. The shim manages background audio and overrides some visibility/focus behavior; its runtime effects were not tested here. The whole hosted artifact must therefore **not** be described as byte-identical or behaviorally unchanged.

[Sanitized publication evidence and all file hashes](evidence/public-release-2026-12-04.json) distinguish the coordinator's browser observations from the independent CDN comparison. A separate command-line request to the main listing returned HTTP 403; no bypass was attempted. Public listing availability is supported by the coordinator's signed-out Chrome observation, while all CDN file requests succeeded.

## Scope and remaining observations

The PlayKovo page is verified public. Partner-website catalog distribution was authorized at submission, but availability on individual partner sites has not been verified. Optional mobile/app-store distribution remained off. This release does not establish audience figures or revenue. The game package has local saves and no in-game ads or purchases; surrounding provider-page advertising is separate.

No tests, browser test harnesses or gameplay tests ran during this publication-evidence task. Keep the public link current, and treat any future upload as a separate update subject to review.
