# Corrected Playgama QA candidate — 30 November 2026

This records a source review and the completed package binding for the integrated corrections following the [initial numbered checklist](pre-upload-checklist-2026-11-30.md). It updates the affected items without replacing that historical evidence. Requirements were checked against the official provider checklist retrieved for this task, including its [technical](https://wiki.playgama.com/playgama/game-requirements/technical-requirements.md), [user experience](https://wiki.playgama.com/playgama/game-requirements/user-experience-requirements.md) and [content](https://wiki.playgama.com/playgama/game-requirements/content-requirements.md) pages. The release coordinator refreshed the complete official checklist during integration and confirmed unchanged requirements with no unavailable general pages. Partner-specific requirements remain unresolved until distribution partners are selected.

The changes address the six concrete source gaps and the additional long-press risk. **Source-supported is not a runtime pass or provider acceptance.** The source reviewer ran no builds, tests, browser harnesses, device checks or uploads. The release coordinator subsequently built and uploaded the first package below; its automatic startup check failed. A replacement SDK package then passed automatic archive/startup processing, as recorded in the final section and [upload report](qa-upload-2026-11-30.md). Public sandbox/catalog publication remains separate.

## Package binding — first corrected artifact, rejected at startup

The release coordinator reported a successful release-wrapper exit after building the immutable source revision below. The manifest retained in the [first upload receipt](evidence/qa-upload-initial-2026-11-30.json) binds the ZIP, emitted files, content and validation flags to that revision. These values belong to the first corrected candidate, rejected by the provider startup check; they must not be used for the later replacement that passed automatic processing. A later documentation commit does not change the package's source revision.

| Field | Current evidence |
| --- | --- |
| First corrected source revision | `db7e8778774f80997719eb13d54eb005d6c423ec` |
| First corrected archive path | `platforms/web/playgama/build/build-playgama.zip` |
| First corrected archive SHA-256 | `156bb9c8097205a52ff61f2ad0eb3b029a2ed428e5af059d103d6d796556d7de` |
| Archive inventory and compressed size | 33 files; 6,029,723 archive bytes |
| Emitted runtime size | 6,901,322 bytes (`runtimeBytes` in the manifest); distinct from compressed ZIP size and from startup peak memory |
| Entry point and configuration | Root `index.html` and `playgama-bridge-config.json`; project `cmx2tw0o14lwxn50hu3s20hif`, channel `playgama` |
| Target build and emitted-byte audit | Manifest records `types: true`, `content: true`, `artifact: true`. The release coordinator reports passing target type checks, platform boundaries, 16-locale checks, audio hashes/notices and decrypted-content checks. |
| Four separate compressed audio assets and bundled license notices | Manifest inventories `assets/action-lXmS4eS-.mp3`, `assets/cozy-puzzle-Bc6aBtAl.mp3`, `assets/loss-Q8BOakt9.mp3`, `assets/win-DpckqDgK.mp3` and `third-party-licenses.txt`; source-matching audio hashes and complete notices passed the release audit. |
| Curated content binding | SHA-256 `065382afc6c6602ab004805141432598ff2b9b4dae78146232cf5fb9a8c99ba9`; 40 excluded IDs, 140 retained riddles per locale and 16 audited locales |
| Hosted runtime verification | Manifest records `hostedPreview: false`; no browser/device, listening, native ad, storage-survival or provider-hosted acceptance result is inferred from the ZIP audit. |
| Provider build identifier, processing result and QA status | `cmx2v88744tiin70hvh175827`: unpacked `DONE`, state `PROBLEM`, reason `BRIDGE_NOT_INITIALIZED`, Bridge `NOT_FOUND`; see the startup result below. |

## Changes to the initial findings

| Rules | Integrated source evidence | Remaining acceptance |
| --- | --- | --- |
| 3.3.1–3.3.5; 2.1.6 | [`ReadyPlaygamaGame.tsx`](../../platforms/web/playgama/src/ReadyPlaygamaGame.tsx) connects bundled music, button/round effects and a persistent translated mute toolbar to initial Bridge audio state, pause/resume and persisted mute preference. Controls are disabled during pause/save, failed preference writes have Retry, and login waits for a settled preference save. The [audio controller](../../platforms/web/playgama/src/audio/PlaygamaAudio.ts) uses recorded compressed assets, trusted gestures, visibility/page lifecycle handling and cleanup. [Audio provenance](audio-assets.md) identifies the CC0 creators and exact hashes. | Listen to the music/effects, confirm first-gesture playback and looping, and exercise pause, ad, hidden-page, reload and resume behavior on supported browsers. A source review does not establish mix quality or autoplay compatibility. |
| 4.3.2 | [`LocalGameIcon.tsx`](../../src/gameplay/components/local/LocalGameIcon.tsx) supplies purpose-drawn SVG icons used for mode cards, results, coins, badges, backspace and achievement state. The formerly rendered emoji replacements are removed from the reviewed local-game views. | Human visual inspection of the complete UI, mobile/desktop layouts and provider quality judgment. Replacing emoji alone does not certify the broader design-quality rule. |
| 3.4.1–3.4.2 | Startup failure now receives initialized Bridge language or English from [`main.tsx`](../../platforms/web/playgama/src/main.tsx); [`playgamaStartupError.ts`](../../platforms/web/playgama/src/playgamaStartupError.ts) no longer consults browser language. Successful startup remains Bridge-based. | Observe supported, unsupported and failed-startup language paths on the provider. |
| 1.5.4; 1.4.7 | The ready host uses Bridge `device.type` to choose touch controls for mobile/tablet and desktop controls otherwise. [`LocalGameApp.tsx`](../../src/gameplay/components/local/LocalGameApp.tsx) suppresses the optional letter grid for desktop. Selection is independent of viewport width; tutorial instructions follow the selected input device. | Verify actual Bridge classification, tablet landscape, touch/native keyboard behavior and desktop keyboard/mouse use. Device declarations need corresponding evidence. |
| 3.1.3 | Playgama enables interactive guidance before an incomplete tutorial's menu. [`LocalGameGuidance`](../../src/gameplay/components/local/LocalGameViews.tsx) explains answer entry/submission and requires interaction with three colour-feedback examples before Continue. Completion uses the existing saved preference, and the guide can be reopened from menu/settings. New instructions exist in all 16 locales. | First-time comprehension, assistive-technology behavior, translated layout and saved/reopened tutorial journeys require observation. |
| 4.1.2–4.1.3; 4.2.3; 3.1.2 | Target-only [curation](content-review-2026-11-30.md) removes the two original war examples and additional translated political/war/religious references from every locale and Classic/Daily order. The expanded movie/entertainment-name exclusions under 4.2.3 bring the total to 40 excluded canonical IDs. The retained pool contains 140 riddles per locale: 43 easy, 48 medium and 49 hard, for 2,240 localized records. The generator binds curation to the reviewed source digest, and the [artifact audit](../../platforms/web/playgama/scripts/audit-playgama-content.mjs) compares every decrypted emitted locale with the filtered source. | The completed package audit passed for all 16 decrypted locale packs. Native-speaker proofreading, remaining borderline content, difficulty progression and provider editorial acceptance remain separate. This is a bounded editorial screen, not a comprehensive content certification. |
| 1.4.5 | The Playgama game wrapper suppresses text selection and touch callouts; its context-menu handler prevents game-field menus while retaining the native-input exception. [`playgama.css`](../../platforms/web/playgama/src/playgama.css) explicitly restores input/textarea selection and callout behavior. | Check actual long presses and the iOS magnifier on the game field; confirm normal answer-input editing remains usable. CSS and event wiring do not prove device behavior. |

The Bridge storage adjustment also resolves the initial literal array-syntax concern: the session loads game save and mute preference together with `get([saveKey, muteKey], false)` and writes arrays through Bridge. Audio preference is initially muted while that read is incomplete. The implementation adds no direct browser-storage path. Storage survival and identity transitions are still runtime checks under 3.2.3 and 3.3.4.

## Audio notices and file delivery

Source inspection confirms that [`webTargetViteConfig.ts`](../../scripts/web/build/webTargetViteConfig.ts) passes `src/audio/assets/AUDIO-NOTICES.txt` only for the Playgama target. [`webTargetDependencies.ts`](../../scripts/web/build/webTargetDependencies.ts) appends that file to the emitted `third-party-licenses.txt`. This retains music provenance and the verbatim Kenney license in the same artifact notice file already exempted from runtime URL scanning. Other targets receive no Playgama asset notice.

All four MP3 imports now use the installed Vite-supported `?url&no-inline` query, preventing the short effects from being inlined. The artifact audit requires four separate emitted MP3s with source-matching hashes, requires the full audio notice, and verifies that the actual controller and toggle modules are in the emitted dependency graph. The completed package inventory and release audit confirm those four separate files, their source-matching hashes and the bundled notices. This establishes delivery and provenance, not audible quality or browser playback.

## Remaining numbered unknowns

Unchanged source-supported and not-applicable items retain the initial review's assessment. These unresolved groups require evidence beyond the changes above:

| Rules | Evidence still needed |
| --- | --- |
| 1.1.1–1.1.3 | Required-step timing, accurate publication declarations and discoverability of every declared feature. Automatic Bridge detection passed for the replacement recorded below; that does not complete these runtime checks. |
| 1.2.3 | Guest continuation after failed/cancelled/stuck sign-in and identity changes, including native authorization and the timeout/retry path. |
| 1.3.3 | Provider startup peak-memory result; asset size is not memory evidence. |
| 1.4.1–1.4.7; 1.5.1, 1.5.3–1.5.4 | Mobile fullscreen, native keyboard, declared orientation, touch reliability, long press, mobile startup, platform-appropriate instructions and desktop/tablet controls. |
| 1.6.1–1.6.8 | Declared viewport/orientation coverage; no clipping, overlap or unwanted outer scrollbars; readable text; complete pop-up controls; square-window and one-hand play. |
| 1.7.1–1.7.3 | Complete playthroughs, interruptions, supported browsers, operating systems and physical devices. |
| 2.1.2–2.1.7 | Native interstitial execution, correct natural-break placement/orientation, input/audio pause and successful/failed/skipped/timed-out ad recovery. |
| 3.1.2–3.1.3 | Curated difficulty and tutorial effectiveness with actual players/devices. |
| 3.2.3; 3.3.4–3.3.5 | Save/mute survival through reload, rotation, ad, backgrounding and resumed sessions. |
| 3.3.1–3.3.3 | Audible quality, first-gesture behavior and findable working mute control. Separate emitted music/SFX and notices passed the package audit; that is not a listening or device result. |
| 3.4.3 | Editorial accuracy of every declared locale, including new guidance/audio labels and Portuguese regional interpretation. Structural locale coverage alone is insufficient. |
| 3.5.1 | Final publication-request title matching the in-game title. |
| 4.1.1–4.1.10 | Broader multilingual editorial judgment beyond the documented restricted-theme screen; provider acceptance of retained contextual/borderline references. |
| 4.2.1–4.2.3 | Owner authorization and overall asset/content rights, plus catalog originality/overlap. Emitted-content enforcement of the documented movie/entertainment-name exclusions passed the package audit; licensed audio and that bounded screen do not settle all game rights. |
| 4.2.4–4.2.5; 4.3.1–4.3.2 | Overall content/presentation judgment, originality and human visual refinement. No unrelated-brand impersonation or promotion was established by the reviewed source, but no complete rights/quality certification is claimed. |
| 4.4.1 | Owner/provider adequacy of consent and data-use disclosures for the optional native identity and save behavior. |
| Selected partner requirements | Partner-specific additions and distribution-overlap choices after target partners are identified. |

The initial telemetry finding is unchanged: the game reports lifecycle/round results but has no complete performance-sample or progression-event pipeline. The retrieved guide identifies that as development work, explicitly outside the publication gate. It should remain visible as unfinished work without being misreported as an automatic upload rejection.

## First provider startup check

The authorized upload created archive `cmx2v88744tiin70hvh175827` on 30 November 2026 at `06:06:51.519Z`. Its upload returned HTTP 200 and unpacking finished. At `06:08:03Z`, automatic analysis returned `PROBLEM`, reason `BRIDGE_NOT_INITIALIZED`, with Bridge `NOT_FOUND`:

> Playgama Bridge never initialized in this archive. Fix the SDK setup and upload a new archive.

The [provider certification page](https://developer.playgama.com/qa-tool/cmx2v88744tiin70hvh175827?mode=certification) showed the missing initialization message. Its game iframe requests the official `qa_tool` adapter. The package forced `playgama`, overriding that SDK selection and bypassing the QA handshake. The native identity escape hatch also needs a QA-specific Bridge identity path because the official QA adapter does not expose the production user service. This is a concrete startup defect, separate from the earlier source/UI fixes. [The first upload receipt](evidence/qa-upload-initial-2026-11-30.json) retains the exact rejected package and provider response.

A corrected SDK candidate must be packaged and uploaded separately; this failed archive must never be described as accepted. Browser use here read the provider startup error and iframe URL; no gameplay test suite or browser harness was run. Public sandbox/catalog publication and moderation submission have not occurred.

## Replacement SDK package — automatic processing passed

At `2026-11-30T06:14:51Z`, the replacement archive `cmx2vh4zu4nnyn50hrkvr45r9` from source `27dc448c6159f1c8d77769e6d9d61b49f603d945` returned `PASSED` / `DONE` / Bridge `FOUND`, with JavaScript Bridge `2.4.4`. Its ZIP SHA-256 is `02d9cc6c2e3fc6d8e2962c531225278f560807cdffe316456696e7b62db83020` (6,029,592 bytes, 33 files). The official QA adapter is now allowed to initialize, with a separate QA identity path; the first rejected archive and its evidence above remain unchanged.

The [replacement upload report](qa-upload-2026-11-30.md) and [provider receipt](evidence/qa-upload-2026-11-30.json) bind the new artifact and returned [QA tool link](https://developer.playgama.com/qa-tool/cmx2vh4zu4nnyn50hrkvr45r9). This later result resolves exact-archive ingestion and automatic Bridge detection from rules 1.1.1–1.1.3 and 1.3.1–1.3.2; required runtime behavior, publication declarations and human certification remain unverified.

The application remains `DRAFT`, with no active archives and no catalog availability. Three required covers are missing; human QA/certification and form completion block the sandbox path. No moderation submission, sandbox/catalog publication, gameplay test suite or browser harness is recorded for the replacement. The current description is **a developer QA candidate with successful automatic archive/startup processing and outstanding human/runtime checks**, not a publicly released or fully certified game.
