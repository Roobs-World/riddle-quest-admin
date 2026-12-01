# Playgama numbered source review — 30 November 2026

Scope: read-only source and generated-package inspection. No tests, browser,
device checks, builds, uploads or account mutations performed by this reviewer.
Current provider requirements were supplied by the parent from the official MCP
at `/tmp/riddle-quest-playgama-current-requirements.json`; all six general pages
were available. Partner-specific rules remain pending because no distribution
partners have been selected.

Package inspected: `platforms/web/playgama/build/build-playgama.zip`, source
`595ae6f21cae7c0112a25eb6a9f554eb502f372b`, SHA-256 recorded in its manifest as
`9f25d3596c2ea9e58ef47b6b798e6987abdabccb6f21fa9b89948a641b0f9df5`.
Its inventory has 29 files, 2,004,305 unpacked bytes, ASCII filenames, root
`index.html`, and root `playgama-bridge-config.json`. No audio or video files are
present. These are package facts, not hosted acceptance.

## Concrete gaps to resolve before upload

1. **3.3.1–3.3.3: no game audio or mute control.** The imported local-game path
   has no playback implementation, and the ZIP has no compressed music/SFX.
   `src/gameplay/hooks/browser/useLocalGameBoot.ts:18` only assigns the audio
   preference to a DOM data attribute. `LocalGameApp.tsx` renders reduced-motion
   preferences and optional login settings, but no audio controls. Add licensed
   compressed music and SFX plus a mute control, using the existing platform
   pause/audio state. No procedural-tone violation was found; audio is absent.
2. **4.3.2: emoji replace UI icons.** `LocalGameApp.tsx:251` uses emoji for
   results; its Classic/Daily cards use planet/sun emoji around lines 597/614.
   `LocalGameViews.tsx:12` and `:30` use emoji badges/coins;
   `LocalAchievementCollection.tsx` renders the catalog emoji icons. These are
   live imported UI, not unused assets.
3. **3.4.2: browser language fallback.**
   `platforms/web/playgama/src/playgamaStartupError.ts:5` uses
   `navigator.language`. Current requirements permit only Bridge language and
   English fallback. The normal successful path uses Bridge correctly.
4. **1.5.4: desktop touch-keyboard controls are not device-aware.**
   `LocalGameApp.tsx:347` renders the Latin virtual keyboard based on the answer,
   without a Bridge `device.type` consumer. The only hiding rule is a narrow
   landscape CSS media query. The current rule explicitly requires device-based
   desktop/mobile control selection. If the provider considers this word-game
   keyboard an exception, obtain that acceptance rather than assuming it.
5. **3.1.3: onboarding does not teach the gameplay.** The guidance block around
   `LocalGameApp.tsx:556` only says to choose Classic/Daily and can be dismissed.
   There is no interactive onboarding or explanation of entering an answer,
   submitting, letter colours or the goal in the imported local-game views.
6. **4.1.2: war references in playable content.**
   `src/content/generated/youtube-content-v1.json` includes
   `race:history:13` (the peninsula naming the war of 1853–1856, answer Crimea)
   and `race:history:16` (a 1916 First World War battle, answer Verdun).
   Both IDs occur in Classic order and Daily segments. The current rule forbids
   references to conflicts and wars. These must be replaced or excluded for the
   Playgama content artifact. A complete multilingual editorial review remains
   outstanding; this bounded scan does not certify all other content.

## Required Bridge steps

| Step | Source assessment |
| --- | --- |
| 1, ship config | Supported: root config is packaged; source and emitted values are bound by the artifact audit. |
| 2, initialize first | Supported: `index.html:4` loads the official Bridge synchronously first; `main.tsx:6` awaits initialization before dynamically importing React/game/CSS. Provider startup still unverified. |
| 3, Bridge language | Normal path supported in `PlaygamaSdkPort.ts:100`; startup-failure browser fallback violates 3.4.2 as above. |
| 4, Bridge-only save/load | One combined game-save key is loaded once through Bridge before the ready view. Meaningful transitions use the shared save gate and Bridge set; no direct browser storage found in this imported path. The implementation uses `get(saveKey, false)`, while the new wording explicitly shows `get([...])`; align with array syntax if strict literal compliance is required. Real reload/identity/cloud behavior remains unverified. |
| 5, pause/audio | Source handles Bridge pause/audio and document visibility, makes gameplay inert and stops lifecycle activity. Audio playback is absent, so real mute/resume behavior cannot pass the sound requirements yet. |
| 6, game_ready | Supported: sent once after data is loaded and the ready view mounts, gated against pause. Hosted timing still needs observation. |
| 7, interstitials | Supported: only after committed non-skip round completion and player dismissal. No custom ad-frequency cooldown; Bridge decides frequency. Native ad execution remains unverified. |
| 8, unsupported capabilities | Login is capability-gated; external privacy link is gated by `isExternalLinksAllowed`. No shop, platform leaderboards, rewarded ads or social UI are declared/implemented. |

## Complete numbered checklist mapping

“Source-supported” means the implementation supports the rule; it is not a
runtime pass. “Pending” requires hosted/device/editorial/owner evidence.

| Rules | Assessment and evidence |
| --- | --- |
| 1.1.1 | Source uses official v2 stable CDN and checks minimum 2.4.4. Mutable current CDN and provider SDK detection need hosted observation. |
| 1.1.2 | Partial: Bridge steps above, with language/audio/control gaps. |
| 1.1.3 | Keep declarations to solo Classic/Daily, local progression and optional native sign-in. No multiplayer, payments or platform leaderboards in this target. Actual publication form and discoverability pending. |
| 1.2.1, 1.2.2 | Source-supported guest startup; login is offered only from idle settings, never automatically. |
| 1.2.3 | Failure path restarts from the Bridge identity and shows a notice; a stuck authorization times out to retry/reload after 30 seconds (`PlaygamaPlatformEntry.tsx:44`). Verify cancellation, timeout and continued guest access on the provider. |
| 1.2.4 | No external analytics in source/artifact dependency list; target audit rejects common analytics providers. |
| 1.2.5 | Application assets and content bundled; official required Bridge CDN is the SDK exception. Artifact audit rejects other resource URLs. |
| 1.2.6 | Source-supported: privacy link rendered only when Bridge permits external links (`PlaygamaPlatformEntry.tsx:58`). |
| 1.2.7 | Source-supported: no origin/top-frame lock. Exact selected adapter validation is present, not a launch-URL restriction. |
| 1.3.1 | Package inventory is approximately 2 MB unpacked, below 300 MB. |
| 1.3.2 | Root HTML/config and ASCII names confirmed by ZIP inventory. |
| 1.3.3 | Pending provider startup memory measurement; source size does not establish peak memory. |
| 1.4.1 | Pending mobile fullscreen host behavior. No app fullscreen request found; filling an iframe is not proof of fullscreen. |
| 1.4.2 | Source-supported native text input/focus (`LocalAnswerInput.tsx:39`); actual mobile keyboard behavior pending. |
| 1.4.3 | Orientation declaration pending physical layout acceptance; source has responsive portrait/landscape rules. |
| 1.4.4 | Buttons/native input support touch in source; real touch reliability pending. |
| 1.4.5 | Gap/risk: no `user-select`, `-webkit-touch-callout` or context-menu prevention in imported styles/entry. Long-press selection/magnifier must be checked and suppressed on the game field while preserving native input behavior. |
| 1.4.6 | React/DOM build has no engine/WebGL warning code; mobile startup still pending. |
| 1.4.7 | No explicit WASD/Space/mouse tutorial found; virtual keyboard symbols/native input are present. Mobile wording/device check pending. |
| 1.5.1 | Source-supported mouse buttons and physical native text/Enter/Backspace input; runtime pending. |
| 1.5.2 | Source-supported: input intentionally leaves Escape untouched (`LocalAnswerInput.tsx:98`). |
| 1.5.3 | Both input paths exist; device acceptance pending. |
| 1.5.4 | Source gap: virtual keyboard is not selected by Bridge device type, above. |
| 1.5.5 | Not applicable: no pointer lock/cursor capture. |
| 1.6.1, 1.6.2 | Responsive CSS and sizing exist; all declared size/orientation screenshots and interaction checks pending. |
| 1.6.3 | Source-supported outer document overflow hidden; `.yt-shell` internal scrolling is used. Real host scrollbar observation pending. |
| 1.6.4 | Pending small-screen, long translation, square and landscape overlap/clipping checks. |
| 1.6.5 | Results, progress, settings and reset confirmation have continuation/back/cancel controls. Full pop-up journey pending. |
| 1.6.6 | Pending one-hand/no-extra-scroll gameplay acceptance; active field can overflow internally on small viewports. |
| 1.6.7, 1.6.8 | Pending legibility and square-window acceptance; clamp sizing alone is not proof. |
| 1.7.1, 1.7.2, 1.7.3 | Pending complete gameplay, interruption, native ads, current multi-browser and OS/device checks. No tests or browser harness ran for this review. |
| 1.8.1, 1.8.2 | Not applicable: no game video player or video files in package. |
| 2.1.1 | Source-supported: only Bridge interstitial consumer; no third-party/custom ad source. |
| 2.1.2, 2.1.3 | Source-supported natural-break interstitial call after saved win/loss; exact native execution pending. |
| 2.1.4, 2.1.5 | Pending native ad placement/orientation observation; no app banner overlays. |
| 2.1.6 | Pause/inert state wired to ad loading/open and native pause. Audio missing; playback behavior cannot yet be accepted. |
| 2.1.7 | Native `failed` and thrown call paths resume; unavailable capability skips the ad. Silent SDK timeout retires session after 120 seconds rather than resuming behind an unknown overlay. Hosted failure/skip/timeout behavior pending. |
| 2.2.1, 2.2.2, 2.2.3, 2.2.4, 2.2.5 | Not applicable: rewarded ads disabled, no rewarded UI/rewards. |
| 2.3.1, 2.3.2 | Not applicable: banner and advanced-banner ads disabled. |
| 2.4.1, 2.4.2, 2.4.3, 2.4.4, 2.4.5, 2.4.6 | Not applicable: no paid shop or purchases in target; local earned coins are non-purchasable. |
| 2.5.1, 2.5.2 | Source-supported internal-only progression/economy; no cash-out, external rewards, store, casino or lottery mechanism. |
| 3.1.1, 3.1.1.1, 3.1.1.2 | Source-supported puzzle interactions and persisted Classic/Daily progression. |
| 3.1.1.3 | Not needed as alternative criterion; no storyline claimed. |
| 3.1.2 | Source has 60 easy, then 60 medium, then 60 hard Classic riddles and a riddle-game setting. Actual difficulty progression/editorial quality pending. |
| 3.1.3 | Onboarding gap described above. |
| 3.2.1, 3.2.2 | Source-supported combined save through Bridge; no direct browser-store bypass found. |
| 3.2.3 | Pending native reload/rotation/ad save-survival verification. |
| 3.3.1, 3.3.2, 3.3.3 | Unmet: audio assets/playback/mute UI absent. |
| 3.3.4, 3.3.5 | Lifecycle plumbing exists but audible implementation/verification missing. |
| 3.4.1 | English fallback is supported in `resolveYouTubeLocale`; English copy/content exists. |
| 3.4.2 | Unmet in SDK startup failure only: `navigator.language`. Normal path is Bridge-based. |
| 3.4.3 | Sixteen content/copy locales present; translation completeness/build validation does not establish editorial accuracy. Declare only verified variants; Portuguese regional mapping needs care. |
| 3.4.4 | Not applicable: no language selector; follows Bridge locale. |
| 3.5.1 | Source-supported: all 16 title strings and root HTML say Riddle Quest. |
| 4.1.1 | Text puzzle source has no realistic violence images; full multilingual content review pending. |
| 4.1.2 | Unmet: playable Crimea/First World War history riddles, above. Political/historical references elsewhere require review too. |
| 4.1.3, 4.1.4, 4.1.5, 4.1.6, 4.1.7, 4.1.8, 4.1.9, 4.1.10 | Pending full multilingual editorial review; source and bounded text scan are not sufficient to certify absence. |
| 4.1.11 | Source-supported absence of gambling/financial-trading mechanics and paid chips. |
| 4.1.12 | Not applicable to the current solo/no-chat target: no player-written text is displayed to other players. The provider name is displayed to its own signed-in player only. |
| 4.2.1, 4.2.2, 4.2.3 | Owner/licensing/originality evidence pending. Dependency license inventory does not prove content, music, brand or catalog-originality rights. |
| 4.2.4, 4.2.5 | No unrelated-brand impersonation or promotional mechanic found in the app path; full content review remains pending. |
| 4.3.1 | Owner/art provenance and human visual refinement need evidence; no quality metric inferred. |
| 4.3.2 | Unmet: emoji stand in for UI icons; broader visual-quality judgment also pending. |
| 4.4.1 | Native optional authorization and a capability-gated privacy link exist. Owner/provider consent and data-use adequacy remain unverified; no legal-compliance conclusion. |
| 5.1.1 | Not applicable: JavaScript/React, not Unity. |

The game-self-check page adds no new numbered requirements; its concerns are
covered in the mappings above. This review must not be represented as a fully
checked or publication-ready archive.

## Safe draft metadata and telemetry

- Engine: `js`; title: Riddle Quest; category: `words` under the provider's
  core-mechanic rule. A safe description is: “Read a riddle, enter a word and use
  colour-coded letter feedback to find the answer. Play through Classic puzzles
  or return for the Daily Challenge, earning in-game coins for hints.”
- Controls: click/tap the answer field, type letters, press Enter or Submit;
  Backspace removes a letter. Hint/extra attempt/Classic skip spend earned local
  coins. Do not claim multiplayer, paid purchases, native leaderboards,
  cross-platform accounts, global Firebase economy or live publication.
- Do not certify mobile devices, orientation coverage, rights or multilingual
  editorial accuracy from the build alone. Distribution-overlap choices remain
  a separate owner decision.
- Current code reports Bridge lifecycle and round-result messages, but has no
  `performance_sample` implementation or custom progression event pipeline.
  Config sets `sendAnalyticsEvents: false`. The fetched telemetry guide calls
  instrumentation required development work but explicitly **not a publication
  gate**; report this missing work without pretending it blocks upload by itself.

