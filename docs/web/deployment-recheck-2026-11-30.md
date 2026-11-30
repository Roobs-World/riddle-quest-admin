# Public deployment recheck — 30 November 2026

The standalone game remains public at [riddle-quest-web.vercel.app](https://riddle-quest-web.vercel.app/). The authenticated Vercel CLI independently reports deployment `dpl_7cxjbgxMEHAfLV1nife2R6BQ3Aqq` as **Ready**, targeting production.

At **08:22:52 UTC**, all **395 public files** returned HTTP 200 and matched the SHA-256 and byte length in the existing phone-fix release inventory. Total runtime bytes: **5,964,491**. See the [complete fresh readback](evidence/public-deployment-recheck-2026-11-30.json).

- Live source: `cddf5a60f67eba2f582a1ee2dcc41be92cc82f7c`.
- Associated ZIP SHA-256: `fc9d6d7e8dda4e2163ab4045862f2fc89aefb8e26cc57b99e740a12c53cd13d8`.
- The source `0a64e94000a612fabade1222b3f23e1102dc78f9` belongs to the earlier public release. A downstream handoff still pinned to that source will correctly reject the newer live bytes; it must deliberately rebind to this verified release rather than overwrite the intentional phone-navigation changes.

No upload, replacement or rollback was needed. Online accounts, multiplayer, Stripe and Google H5 ads remain disabled as recorded in the [phone-fix release](phone-fix-release-2026-11-30.md). This check establishes current public artifact identity; it does not extend browser gameplay or physical-device acceptance. No tests or browser harness ran.
