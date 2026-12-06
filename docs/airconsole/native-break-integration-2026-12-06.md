# AirConsole native breaks — 6 December 2026

The owner authorized AirConsole-native ads and provider-required release checks on 6 December. This unit integrates the official `showAd()` API into the existing TV/phone game. It uses AirConsole's native multiscreen/Hero promotion flow, with no AdMob or third-party advertising SDK. Revenue, provider acceptance and actual promotion delivery are not established by this integration.

## Real game trigger

`Screen` passes its current owner's `requestBreak` callback to the existing shared `LocalGameApp.onNaturalBreak` extension. The shared view invokes this callback when the player leaves a completed Classic or Daily result, including wins, losses and skips. That button remains disabled while the result's save is pending, blocked or paused. The shared view prevents overlapping requests and retires continuations when its game lifetime unmounts. No shared game source was changed for this integration.

This implements the checklist's level-boundary option. It does not interrupt an unfinished riddle with a timer. AirConsole decides whether a request actually displays a promotion and limits its frequency.

## Lifecycle and recovery

Only the screen can request a break. Admission rechecks the connected native master, current owner lifetime, controller heartbeat, visibility, native pause and failure state. The target pauses input and publishes audio-disabled state before calling `showAd`. One request may be pending at a time.

`onAdShow` maintains the native ad pause on both screen and controller, including unsolicited platform promotions. `onAdComplete(true)` and `onAdComplete(false)` are the only successful completion paths. Completion clears only the ad cause; a hidden screen/phone, native pause, disconnected master or failed cloud transport still blocks play. Audio-enabled updates are published before pause/resume notifications, preserving the shared boot controller's pending audio state.

A request that receives neither a start nor completion callback within 60 seconds fails closed and requires reload. A throwing SDK send is also treated as ambiguous. Late callbacks cannot admit another request after that transport retires. Once `onAdShow` arrives, the start-response timer is cancelled: an actually displayed promotion remains paused until its provider completion callback, without a timer pretending that it closed. No fallback ad, grant or reward is generated.

Ownership uses an instance identity as well as UID. After A→B→A, the old A callback cannot act for the new A lifetime. A fatal native-break transport remains fatal across owner changes until the screen reloads. Existing cloud UID retirement remains in place.

## Verification and limits

The two target suites pass **29 tests**: 15 cloud ownership cases and 14 native-break/runtime cases. The latter exercise successful/no-fill completion, duplicate prevention, unavailable screen/owner admission, start timeout, shown-promotion waiting, unsolicited native promotion, send failure, disposal, independent native/visibility/disconnection gates, audio restoration, fatal handoff and nonfatal A→B→A ownership. They run the real target coordinator/runtime with a typed fake SDK and timer/event environment. They do not run a browser or deliver a real promotion.

The artifact audit now requires native break consumers and their emitted module while rejecting third-party ad SDK markers and purchase APIs. The release command runs the two authorized target suites, then builds and seals an exact clean source revision. The [earlier local verification](local-verification-2026-12-06.md) remains an accurate record of the unchanged 4 December ZIP checked before this implementation.

## Replacement seal

The completed release from source **`4cd050a776fdb1625553bb17a17bda6cc27e8822`** passed the 29 target tests, target types, layout/boundaries, content, locale and artifact audits. At **2026-12-06T14:09:53Z**, independent ZIP CRC/inventory/hash checks matched all 28 entries to the manifest and existing runtime files. Exact copies replaced only the AirConsole ZIP/manifest in the canonical ignored upload staging area, with the AirConsole instructions updated. No provider upload occurred.

- ZIP: **1,049,357 bytes**, SHA-256 `b42bafb60bd94df0a9767d7c1904ee8fd384481be54fdd3cb0f2e585daf875a7`.
- Runtime: **28 files / 2,041,782 bytes**.
- Manifest SHA-256: `229f4b6a598a1449b20085613d85ca7b38e3cc649935c8877bfc4d683b3d8c74`.

The [native-break candidate receipt](evidence/native-break-candidate-2026-12-06.json) embeds the complete manifest and review/check evidence. The original unpublished ZIP remains in immutable local receipts. An initial packaging attempt was stopped by an audit false positive against React's `onDoubleClick` event; narrowing the prohibited marker to the actual `doubleclick.net` domain preserved the foreign-network exclusion and allowed the final full release to pass.

Private upload, native promotion behavior, real paired-phone input and audio, first-player cloud response/round trip, actual TV/phone/browser compatibility, provider review and public publication remain separate gates. No provider upload or paid action occurs in this unit.

## Verified official contract

Contracts were rechecked on 6 December 2026 against the [API reference](https://airconsole.github.io/airconsole-api/), [SDK 1.11.0 source](https://www.airconsole.com/api/airconsole-1.11.0.js), [AirConsole checklist](https://developers.airconsole.com/airconsole-checklist) and [Hero/revenue guide](https://developers.airconsole.com/airconsole-hero-and-revenue). The native request is screen-only; lifecycle callbacks reach connected devices, and completion reports whether anything was shown. The checklist requires regular break requests and independent pause/audio handling. The revenue guide distinguishes AirConsole-native promotions from third-party advertising; it does not prove this game's earnings.
