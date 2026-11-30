# GameSnacks engineering candidate

The `deploy/gamesnacks` branch contains a dedicated Canvas 2D game presentation, native provider SDK adapter and immutable engineering package. It is **not ready for GameSnacks submission or live monetization**: the inherited marketing images fail the required dimensions/count and contain the superseded presentation. Licensing, exact-artifact hosted validation, accessibility and minimum-device performance remain outstanding.

The [Canvas release evidence](canvas-release-evidence-2026-11-30.md) records the exact packaged source, ZIP hash and successful checks. The [earlier DOM candidate evidence](release-evidence-2026-11-30.md) remains historical.

## Included game and APIs

This target uses the canonical local solo game: 180 classic riddles, the daily puzzle, 16 locales, local progression and achievements. It integrates provider-injected GameSnacks readiness, audio, pause/resume, storage, score, successful/failed completion events and native interstitial opportunities. See the [SDK contract](sdk-contract.md) for exact consumers and official references.

Progress is exclusively stored through `GameSnacks.storage`. It is independent of Firebase accounts and other platforms. The package does not expose the hosted multiplayer, global accounts/economy, cross-platform purchases, notifications or social features. No independent Google advertising tag or external game API is added. The provider decides whether an ad is available and appropriate. This implementation has no rewarded-ad offer or ad-based reward grants.

## Canvas presentation

Google's current technical requirements explicitly require Canvas or WebGL rendering. All visible game UI now uses Canvas 2D, including loading/reset/recovery screens, mode selection, riddles, answer tiles and feedback, native text-entry prompts, the Latin shortcut keyboard, hints, skip/extra guesses, results, progress and every supported achievement. The emitted dependency graph excludes the previous DOM game component and its stylesheet. Rules, bundled content, save migration/recovery, economy and achievement grants remain the canonical shared controllers.

`CanvasSurface` paints a single viewport-sized bitmap, capped at 2× pixel density, and draws only nodes intersecting the viewport. The native scroll surface handles long puzzles and the complete achievement collection without allocating an enormous bitmap. ResizeObserver, window/visual viewport changes and safe-area insets adapt phone, tablet, desktop and software-keyboard layouts. Redraws occur only on state, focus, scroll or size changes; there is no continuous animation loop, and the saved reduced-motion preference is retained.

Transparent, position-aligned semantic controls provide native pointer, Tab/Enter/Space, screen-reader headings/status/progress and IME behavior. They paint no visible game UI. Focus is drawn on Canvas and restored when a temporarily unavailable save-dependent control returns on the same screen. The native text editor reuses the existing composition/backspace controller; in-progress composition is drawn on Canvas. Existing translations cover all 16 locales, including grapheme-aware wrapping, Arabic direction and tile ordering. Feedback has symbols and localized descriptions as well as color. Unavailable actions are absent, not disabled controls. A missing injected SDK displays a Canvas load-failure screen and does not create a local-storage guest game.

This implements the rendering requirement in source; it is not a claim that Google has approved the accessibility semantics or that every supported browser/device has been observed. The hosted checks below remain mandatory.

## Build and package

Run from the repository root with the existing locked dependencies installed:

```sh
node platforms/web/gamesnacks/scripts/build-gamesnacks.mjs
node platforms/web/gamesnacks/scripts/audit-gamesnacks-artifact.mjs
```

These commands perform source-boundary checks, content/locale audits, TypeScript compilation, the isolated Vite build, metadata assembly and exact-byte artifact validation. They invoke installed tools directly and do not install dependencies. Unit tests and browser harnesses are not part of this build.

Commit the complete source unit on exactly `deploy/gamesnacks`, then run:

```sh
node scripts/release/run-platform-release.mjs gamesnacks
```

The public `pnpm release:gamesnacks` alias resolves to the same command. Packaging refuses any dirty or changed source commit, uses an exclusive release lock, rebuilds the target, compares every archived byte with the audited file hashes, and retains content-addressed ZIPs and JSON receipts in `platforms/web/gamesnacks/build/.gamesnacks-release-receipts/`. New builds do not erase those receipts. The convenience outputs are `platforms/web/gamesnacks/build/build-gamesnacks.zip` and its `.manifest.json`. Both manifest and audit explicitly report `submissionReady: false` and outstanding requirements.

## Remaining provider requirements

1. Observe the Canvas presentation on Google's required browsers and minimum devices, including 9:16, 16:9 and square layouts, touch/mouse, physical keyboard, screen-reader focus, IME/composition, Arabic/CJK/Indic text, software-keyboard resizing, font scaling/zoom, long achievement scrolling, first-frame/startup timing and sustained performance. Source/build checks do not replace these observations.
2. Replace provisional images with a 1920×1080 horizontal banner, a 1080×1920 vertical banner, at least three different full-resolution 16:9/9:16 game screenshots, and compliant 512×512 game/developer icons. The package checks that declared dimensions match existing files; it does not pretend these provisional images meet publication requirements.
3. Complete developer onboarding and licensing using the user-authorized account `craigbeswetherick@gmail.com`. No publisher ID, ad account or private integration contract is invented.
4. Validate the exact finished artifact inside the provider environment: native score/completion events, real pause/resume and ad callbacks including no-fill, storage failure/recovery, audio controls, mobile input, supported aspect ratios and minimum-device performance. Hosted acceptance and publication must be observed before claiming release.

Current requirements: [technical and monetization rules](https://developers.google.com/gamesnacks/developer/requirements), [metadata](https://developers.google.com/gamesnacks/developer/config), [marketing assets](https://developers.google.com/gamesnacks/developer/config/marketing), [developer logo](https://developers.google.com/gamesnacks/developer/config/developer). Checked 2026-11-30.
