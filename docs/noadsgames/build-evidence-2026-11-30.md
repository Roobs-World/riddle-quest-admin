# NoAdsGames candidate evidence — 30 November 2026

Source commit `07a776ea2c025ee3933f9a6acf74c10b5074f170` on `deploy/noadsgames` completed clean-source preparation.

- Candidate manifest SHA-256: `9699734612bfb8fbd94629abe76e3cd88a26920e322da0b388a3b9cd78c792e4`.
- ZIP SHA-256: `325a9dfe22aef751410ea1edb1c2028d8de5ea377e4d73ffba3cecab95d13d3b`.
- ZIP: 1,028,754 bytes, 24 files; runtime: 1,987,581 bytes.
- Unchanged JPEG cover: 1000 × 760, 54,752 bytes; SHA-256 `34b2b86e84bbcf7b8103f991630008b3278f7107245fd631af2a4c4d66341c19`.
- Full [candidate manifest](evidence/candidate-2026-11-30.json), including listing text, cover provenance, source and every file hash.

Passed: platform layout (9 web apps/49 release owners), source boundaries (464 files/1,903 references), full release content (180 riddles/16 languages), all locale keys, TypeScript project build, Vite production build (97 transformed modules), exact dependency inventory, runtime policy/CSP audit, ZIP entry inventory and every decompressed byte hash. The nonmutating `inspect` command also verified the immutable payload and metadata hashes.

Toolchain: Node v24.17.0 and Vite 8.3.8, installed root TypeScript compiler via `@typescript/native/bin/tsc`. No dependency installation, unit tests, browser harness, upload or publication was performed. Existing Vite warnings about a future native config-loader default and Node's inferred module format remain; the production build succeeded.

NoAdsGames has no documented runtime SDK. This candidate implements its published multipart submission API in release tooling, with a durable single-attempt journal. Local browser storage is required; no account, advertising, commerce, analytics, foreign SDK or direct network service is bundled. The real cover shows the equivalent released itch.io classic gameplay and retains its itch.io header. No hosted NoAdsGames verification has occurred. Root owns the explicit POST, provider response evidence, review and publication tracking.
