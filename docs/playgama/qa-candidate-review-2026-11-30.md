# Corrected Playgama QA candidate — 30 November 2026

This is a source review of the integrated corrections following the [initial numbered checklist](pre-upload-checklist-2026-11-30.md). It updates the affected items without replacing that historical evidence. Requirements were checked against the official provider checklist retrieved for this task, including its [technical](https://wiki.playgama.com/playgama/game-requirements/technical-requirements.md), [user experience](https://wiki.playgama.com/playgama/game-requirements/user-experience-requirements.md) and [content](https://wiki.playgama.com/playgama/game-requirements/content-requirements.md) pages. The release coordinator refreshed the complete official checklist during integration and confirmed unchanged requirements with no unavailable general pages. Partner-specific requirements remain unresolved until distribution partners are selected.

The changes address the six concrete source gaps and the additional long-press risk. **Source-supported is not a runtime pass or provider acceptance.** This reviewer ran no builds, tests, browser harnesses, device checks or uploads, and changed only this review document. A separate reviewer covers lifecycle correctness; the release coordinator owns the combined build, package audit and authorized QA upload. Public sandbox/catalog publication remains separate.

## Package binding — release coordinator to complete

Do not carry the old archive's hash, file count or size into this candidate. The four new audio assets add approximately 5.22 MB of compressed audio, and curated content changes the content digest.

| Field | Current evidence |
| --- | --- |
| Final source revision | Pending release coordinator update |
| Corrected archive path | Expected `platforms/web/playgama/build/build-playgama.zip`; final package pending |
| Corrected archive SHA-256 | Pending release coordinator update |
| File count, compressed bytes, unpacked bytes | Pending release coordinator update |
| Target build and emitted-byte audit | Pending release coordinator update |
| Four separate compressed audio assets and bundled license notices | Source hookup confirmed; final archive inventory pending |
| Provider build identifier, processing result and QA status | Pending release coordinator update; no acceptance inferred |

## Changes to the initial findings

| Rules | Integrated source evidence | Remaining acceptance |
| --- | --- | --- |
| 3.3.1–3.3.5; 2.1.6 | [`ReadyPlaygamaGame.tsx`](../../platforms/web/playgama/src/ReadyPlaygamaGame.tsx) connects bundled music, button/round effects and a persistent translated mute toolbar to initial Bridge audio state, pause/resume and persisted mute preference. Controls are disabled during pause/save, failed preference writes have Retry, and login waits for a settled preference save. The [audio controller](../../platforms/web/playgama/src/audio/PlaygamaAudio.ts) uses recorded compressed assets, trusted gestures, visibility/page lifecycle handling and cleanup. [Audio provenance](audio-assets.md) identifies the CC0 creators and exact hashes. | Listen to the music/effects, confirm first-gesture playback and looping, and exercise pause, ad, hidden-page, reload and resume behavior on supported browsers. A source review does not establish mix quality or autoplay compatibility. |
| 4.3.2 | [`LocalGameIcon.tsx`](../../src/gameplay/components/local/LocalGameIcon.tsx) supplies purpose-drawn SVG icons used for mode cards, results, coins, badges, backspace and achievement state. The formerly rendered emoji replacements are removed from the reviewed local-game views. | Human visual inspection of the complete UI, mobile/desktop layouts and provider quality judgment. Replacing emoji alone does not certify the broader design-quality rule. |
| 3.4.1–3.4.2 | Startup failure now receives initialized Bridge language or English from [`main.tsx`](../../platforms/web/playgama/src/main.tsx); [`playgamaStartupError.ts`](../../platforms/web/playgama/src/playgamaStartupError.ts) no longer consults browser language. Successful startup remains Bridge-based. | Observe supported, unsupported and failed-startup language paths on the provider. |
| 1.5.4; 1.4.7 | The ready host uses Bridge `device.type` to choose touch controls for mobile/tablet and desktop controls otherwise. [`LocalGameApp.tsx`](../../src/gameplay/components/local/LocalGameApp.tsx) suppresses the optional letter grid for desktop. Selection is independent of viewport width; tutorial instructions follow the selected input device. | Verify actual Bridge classification, tablet landscape, touch/native keyboard behavior and desktop keyboard/mouse use. Device declarations need corresponding evidence. |
| 3.1.3 | Playgama enables interactive guidance before an incomplete tutorial's menu. [`LocalGameGuidance`](../../src/gameplay/components/local/LocalGameViews.tsx) explains answer entry/submission and requires interaction with three colour-feedback examples before Continue. Completion uses the existing saved preference, and the guide can be reopened from menu/settings. New instructions exist in all 16 locales. | First-time comprehension, assistive-technology behavior, translated layout and saved/reopened tutorial journeys require observation. |
| 4.1.2–4.1.3; 4.2.3; 3.1.2 | Target-only [curation](content-review-2026-11-30.md) removes the two original war examples and additional translated political/war/religious references from every locale and Classic/Daily order. The expanded movie/entertainment-name exclusions under 4.2.3 bring the total to 40 excluded canonical IDs. The retained pool contains 140 riddles per locale: 43 easy, 48 medium and 49 hard, for 2,240 localized records. The generator binds curation to the reviewed source digest, and the [artifact audit](../../platforms/web/playgama/scripts/audit-playgama-content.mjs) compares every decrypted emitted locale with the filtered source. | The combined archive must pass that audit. Native-speaker proofreading, remaining borderline content, difficulty progression and provider editorial acceptance remain separate. This is a bounded editorial screen, not a comprehensive content certification. |
| 1.4.5 | The Playgama game wrapper suppresses text selection and touch callouts; its context-menu handler prevents game-field menus while retaining the native-input exception. [`playgama.css`](../../platforms/web/playgama/src/playgama.css) explicitly restores input/textarea selection and callout behavior. | Check actual long presses and the iOS magnifier on the game field; confirm normal answer-input editing remains usable. CSS and event wiring do not prove device behavior. |

The Bridge storage adjustment also resolves the initial literal array-syntax concern: the session loads game save and mute preference together with `get([saveKey, muteKey], false)` and writes arrays through Bridge. Audio preference is initially muted while that read is incomplete. The implementation adds no direct browser-storage path. Storage survival and identity transitions are still runtime checks under 3.2.3 and 3.3.4.

## Audio notices and file delivery

Source inspection confirms that [`webTargetViteConfig.ts`](../../scripts/web/build/webTargetViteConfig.ts) passes `src/audio/assets/AUDIO-NOTICES.txt` only for the Playgama target. [`webTargetDependencies.ts`](../../scripts/web/build/webTargetDependencies.ts) appends that file to the emitted `third-party-licenses.txt`. This retains music provenance and the verbatim Kenney license in the same artifact notice file already exempted from runtime URL scanning. Other targets receive no Playgama asset notice.

All four MP3 imports now use the installed Vite-supported `?url&no-inline` query, preventing the short effects from being inlined. The artifact audit requires four separate emitted MP3s with source-matching hashes, requires the full audio notice, and verifies that the actual controller and toggle modules are in the emitted dependency graph. Final archive inventory and audit results still belong to the release coordinator.

## Remaining numbered unknowns

Unchanged source-supported and not-applicable items retain the initial review's assessment. These unresolved groups require evidence beyond the changes above:

| Rules | Evidence still needed |
| --- | --- |
| 1.1.1–1.1.3 | Current hosted Bridge detection, required-step timing, accurate publication declarations and discoverability of every declared feature. |
| 1.2.3 | Guest continuation after failed/cancelled/stuck sign-in and identity changes, including native authorization and the timeout/retry path. |
| 1.3.1–1.3.2 | New ZIP inventory, total size, root HTML/config, ASCII filenames and exact package binding. |
| 1.3.3 | Provider startup peak-memory result; asset size is not memory evidence. |
| 1.4.1–1.4.7; 1.5.1, 1.5.3–1.5.4 | Mobile fullscreen, native keyboard, declared orientation, touch reliability, long press, mobile startup, platform-appropriate instructions and desktop/tablet controls. |
| 1.6.1–1.6.8 | Declared viewport/orientation coverage; no clipping, overlap or unwanted outer scrollbars; readable text; complete pop-up controls; square-window and one-hand play. |
| 1.7.1–1.7.3 | Complete playthroughs, interruptions, supported browsers, operating systems and physical devices. |
| 2.1.2–2.1.7 | Native interstitial execution, correct natural-break placement/orientation, input/audio pause and successful/failed/skipped/timed-out ad recovery. |
| 3.1.2–3.1.3 | Curated difficulty and tutorial effectiveness with actual players/devices. |
| 3.2.3; 3.3.4–3.3.5 | Save/mute survival through reload, rotation, ad, backgrounding and resumed sessions. |
| 3.3.1–3.3.3 | Audible quality, correctly emitted music/SFX, first-gesture behavior and findable working mute control. Licensing/source provenance is documented, not a listening or device result. |
| 3.4.3 | Editorial accuracy of every declared locale, including new guidance/audio labels and Portuguese regional interpretation. Structural locale coverage alone is insufficient. |
| 3.5.1 | Final publication-request title matching the in-game title. |
| 4.1.1–4.1.10 | Broader multilingual editorial judgment beyond the documented restricted-theme screen; provider acceptance of retained contextual/borderline references. |
| 4.2.1–4.2.3 | Owner authorization and overall asset/content rights, catalog originality/overlap, and final emitted-content enforcement of the additional third-party movie/entertainment-name exclusions. Licensed audio does not settle all game rights. |
| 4.2.4–4.2.5; 4.3.1–4.3.2 | Overall content/presentation judgment, originality and human visual refinement. No unrelated-brand impersonation or promotion was established by the reviewed source, but no complete rights/quality certification is claimed. |
| 4.4.1 | Owner/provider adequacy of consent and data-use disclosures for the optional native identity and save behavior. |
| Selected partner requirements | Partner-specific additions and distribution-overlap choices after target partners are identified. |

The initial telemetry finding is unchanged: the game reports lifecycle/round results but has no complete performance-sample or progression-event pipeline. The retrieved guide identifies that as development work, explicitly outside the publication gate. It should remain visible as unfinished work without being misreported as an automatic upload rejection.

The appropriate current description is **a corrected QA candidate with source evidence and outstanding runtime/provider checks**. A successful package build or QA upload must not be described as completed moderation, fully verified compliance or public availability.
