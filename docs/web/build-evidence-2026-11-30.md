# Standalone web candidate — 30 November 2026

Clean `deploy/web` source `0a64e94000a612fabade1222b3f23e1102dc78f9` passed the actual release-router command `node scripts/release/run-platform-release.mjs web`.

- Candidate SHA-256: `a09867ab9a23043611fe163da3421c29075241fba319f22475037be00eb86ea4`.
- ZIP SHA-256: `2e334c79e543231d82768a11f05d468ee5ba4687247fc0296ceccc3e8c9b5265`.
- ZIP: 1,031,617 bytes / 25 files; runtime: 1,991,272 bytes.
- Deploy directory: `platforms/web/web/build/dist`.
- [Exact candidate manifest and runtime hashes](evidence/candidate-2026-11-30.json).

Validation passed: source layout (9 browser applications / 50 release owners), import boundaries (468 files / 1,914 references), full bundled release content (180 classic riddles in 16 languages), locale parity, TypeScript project build, Vite production build (101 transformed modules), dependency inventory, emitted runtime/CSP audit, ZIP entry inventory and every decompressed byte hash. The actual release router validated the platform API contract and produced a local candidate only.

The runtime manifest explicitly reports Google ads disabled, with configuration SHA-256 `7e98abe4c84ad17cac507d292c74a3c25843f7d5ce87cfa0e9d0cab59245e883`. The artifact audit confirms the Google loader, adBreak/adConfig implementation, publisher IDs and TCF runtime are absent; CSP also denies connections and frames. The 16-language browser-save/privacy header is included. The scope is local classic/daily play, progression and achievements; no accounts, cloud saves, multiplayer, purchases or ad rewards.

The optional source integration uses real documented Google H5 callbacks. Root review caught and resolved synchronous inert-state restoration and stale callback risks before this source commit: lifecycle reconciles inert synchronously, placement completion is idempotent, and callbacks after completion cannot alter a newer placement. This is source review, not hosted enabled-ad verification.

No approved AdSense/H5/site configuration or reviewed certified CMP deployment was available. Enabled ads remain gated and have not been exercised or published. No fabricated IDs, granted-by-default consent or production test-ad claim was used. Root owns the public Vercel deployment and exact hosted verification.

No external write, push, test or browser harness was performed. Node v24.17.0 and Vite 8.3.8 used existing installed dependencies. Existing module-format / future Vite config-loader warnings remain; the build succeeded.
