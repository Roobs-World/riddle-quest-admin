# GameSnacks Canvas candidate evidence — 2026-11-30

Google's [current requirements](https://developers.google.com/gamesnacks/developer/requirements) require Canvas or WebGL rendering. The dedicated GameSnacks entry now renders the complete existing local game with Canvas 2D and keeps the canonical game authority, content, economy and save logic. Transparent native semantics provide input and accessibility without drawing the presentation.

## Exact clean-source package

- Branch: `deploy/gamesnacks`.
- Packaged source: `3b7ea91ccf62402a109b08f3ae08cdd378e3e86c`.
- ZIP: `platforms/web/gamesnacks/build/build-gamesnacks.zip`.
- ZIP SHA-256: `734bb1802c4abaa027d6056e5fb0de6843cc87c64a5a3f91b0241e9d6fba92c9`.
- ZIP size: 1,817,787 bytes; 28 files.
- Complete runtime: 2,019,781 bytes; runtime plus provisional metadata/assets: 2,807,310 bytes.
- Dependency inventory SHA-256: `b458d24025220a2767ca7c8daee8eeb05eb20f79b4c459f983d79a06599def7d`.
- Content SHA-256: `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020`.
- Full file hashes and exact readiness gates: [immutable package receipt](evidence/canvas-package-2026-11-30.json).

The package command rebuilt from the same clean commit, audited each output hash, compared every ZIP entry and byte with the audited inventory, and retained the content-addressed artifact and receipt outside the runtime folder. This evidence-only follow-up does not change the packaged source.

## Passed checks

`node scripts/release/run-platform-release.mjs gamesnacks` completed successfully, including platform layout and dependency boundaries, complete 180-riddle × 16-locale release content, locale keys/placeholders, TypeScript build, isolated Vite compilation, metadata accuracy, runtime restrictions, dependency/file hashes and immutable ZIP checks. A focused static review addressed keyboard focus restoration during saves and safe-area viewport height. No tests, browser harnesses or provider writes ran.

The emitted graph contains the actual Canvas renderer, native IME editor, shared boot/session hooks, local solo authority, save gate and achievement controller; it excludes the old DOM game component and stylesheet. SDK readiness, host pause/resume/audio state, platform-only storage, committed score/completion and natural-break ad consumers remain in the audited artifact. Static review found no missing Classic/Daily feature or content relative to the previous GameSnacks entry.

The installed Vite configuration emits its existing future-native-loader/module-type warnings. They did not fail compilation or artifact validation; shared build configuration was not changed for this target.

## Remaining release requirements

`submissionReady` remains `false`. Source implementation resolves the previous DOM-rendering blocker; it does not establish hosted rendering acceptance.

1. Observe the exact Canvas artifact on Google's supported browser/device matrix, including touch/mouse, keyboard focus, screen readers, IME, Arabic/CJK/Indic text, zoom, safe areas, software keyboards, supported aspect ratios, first-frame/readiness timing and minimum-device performance.
2. Supply compliant 1920×1080 / 1080×1920 banners, three distinct full-resolution 16:9 or 9:16 screenshots of this Canvas build, and opaque/shadow-free 512×512 developer/game icons. Existing packaged images are explicitly provisional, including the superseded game screenshot.
3. Complete developer licensing/onboarding; validate real injected SDK lifecycle, score/completion, save failure/recovery and ad/no-fill callbacks on the provider; obtain and observe approval/publication.

No hosted preview, upload, acceptance, live monetization or public release is claimed.
