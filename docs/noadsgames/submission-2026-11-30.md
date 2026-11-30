# NoAdsGames submission — 30 November 2026

The official publishing API accepted Riddle Quest as submission **549** at
`2026-11-30T01:17:16.078Z`. Its response is `pending_review`, explicitly not
approved or public. Antivirus, advertising, iframe compatibility and human
review checks are all pending.

The single request used the reviewed ad-free candidate
`9699734612bfb8fbd94629abe76e3cd88a26920e322da0b388a3b9cd78c792e4`,
source `07a776ea2c025ee3933f9a6acf74c10b5074f170`, ZIP SHA-256
`325a9dfe22aef751410ea1edb1c2028d8de5ea377e4d73ffba3cecab95d13d3b`.
It supplied RoobsWorld and the owner-requested registration email. The exact
metadata and inspected gameplay cover are bound in the candidate manifest.

The response is retained in
[evidence/2026-11-30-submission-outcome.json](evidence/2026-11-30-submission-outcome.json),
with the pre-request attempt journal alongside it. Local immutable receipts
remain under `platforms/web/noadsgames/build/.noadsgames-release-receipts/`.
No retry, redirect, duplicate request or browser interaction was used.

The provider documents no submission-status API. Await its decision, then
verify the public URL and exact hosted artifact before claiming publication.
[Official publishing contract](https://noadsgames.org/en/publish-game).

## Release wrapper metadata repair

After submission, the release definition gained the contract, runtime and audit
fields required by the shared release wrapper. The wrapper dry-run then passed.
This metadata repair does not change the already submitted ZIP or its retained
source/candidate receipts. No replacement request was sent.
