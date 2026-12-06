# AirConsole release candidate

The dedicated AirConsole target uses the shared `LocalGameApp`, `LocalSoloAuthority`, content and save controllers for Classic and Daily puzzles, 180 Classic riddles in each of 16 languages, ordered Classic progression, earned coins, hints, continues and achievements. Its presentation is adapted for a TV and phone. This is not a claim of parity with the hosted account, online multiplayer, lobby or profile presentation.

The provider record is private. A local build, an integrated API consumer and provider publication are separate states. See [the 4 December preparation record](candidate-preparation-2026-12-04.md).

The [6 December local verification](local-verification-2026-12-06.md) records 71 passing shared-game/cloud tests and fresh audits of the unchanged sealed candidate. These local simulations do not establish native acceptance.

The subsequent [native-break integration](native-break-integration-2026-12-06.md) adds the owner's authorized AirConsole-native breaks and their lifecycle checks. Its replacement seal is separate from that original artifact.

## Commands and output

Run commands from the repository root on the owner-authorized `deploy/airconsole` branch:

- `pnpm build:airconsole` runs target layout/dependency checks, content and locale audits, target TypeScript compilation, the Vite build and exact artifact audit. It does not run tests or a browser harness.
- `pnpm release:airconsole` requires an unchanged clean source revision, runs the authorized target cloud/native-break suites, performs that build, writes an immutable ZIP and SHA-256 manifest, and compares every extracted ZIP file to the audited runtime bytes. It makes no external upload or publication.

Runtime output is `platforms/web/airconsole/build/dist/`; the ZIP and manifest are `platforms/web/airconsole/build/build-airconsole.zip` and `.zip.manifest.json`. Root entrypoints are **screen.html** and **controller.html**. Both load the [official AirConsole 1.11.0 API](https://www.airconsole.com/api/airconsole-1.11.0.js). Only the controller additionally loads the [pinned official Keyboard component](keyboard-provenance.md), delivered through jsDelivr with SRI. Bundled content has no external content requests. Native SDK services remain external by design.

## Phone controls and membership

`getMasterControllerDeviceId()` selects the sole admitted controller. Its identity is rechecked on connection, disconnection, device-state and premium/master changes, and before each command. Additional controllers receive a waiting view. AirConsole's optional `setActivePlayers(1)` helper is deliberately not used: SDK 1.11.0 selects the first connected device there, which can differ from the Hero-prioritized native master. `silence_inactive_players` is explicitly false, allowing the application to admit the actual master and show waiting states to the others.

The screen exposes only committed, typed React callbacks from real shared controls. `RemoteButton` registers the same action used by the rendered button. `RemoteTextInput` registers the actual authority's text insertion handler. There is no selector-based click bridge or arbitrary event execution. Controls retire on unmount; disabled, disconnected, hidden and inert controls cannot run. Header scroll actions reference only the actual TV game viewport, keeping long riddles, guesses and expanded achievements readable from the phone.

The protocol binds messages to the SDK's actual sender device, a per-phone random nonce, a monotonically increasing sequence, a per-owner screen epoch and the current committed control revision. Stale owners, old views, unknown controls and malformed text are rejected. The phone requests a fresh state after connection and exchanges heartbeats every two seconds. Missing heartbeats for eight seconds suspend gameplay. Screen visibility, controller visibility, native pause and ad-pause signals are independent gates; one resume cannot release another gate. A fatal cloud transport error blocks ordinary input but permits an explicit authenticated-master retry command that reloads the screen. Failure before SDK readiness cannot promise a paired controller: the affected screen or phone provides a relaunch/retry surface.

Screen gameplay language comes from the screen's AirConsole language. Phone UI language comes from the phone's own AirConsole language. Known shared-control labels are translated using the full shared catalog while retaining slot numbers, costs and symbols. Pre-locale English recovery labels have an explicit translation fallback. The phone alphabet remains the puzzle language. It is built from the whole locale's bundled catalog, not from the current answer, and is paged in the official Keyboard. The checkmark inserts the edited batch into the selected answer slots; the separate game Submit action evaluates the guess. Text is bounded, normalized and checked against the permitted alphabet. The editor clears after insertion and retires its command binding on a view/owner change. Its widget stays mounted; React-owned checkmark, cancel and backspace controls use the official valueText/setValue/hide API instead of the library’s deferred action-key timers. No native phone text field is used.

## Save ownership and failure handling

The screen obtains the master controller's **UID**, requests that UID's AirConsole persistent data, and mounts a fresh canonical game session when ownership changes. The game never writes before a successful load. An explicit UID object with no game key is an empty save. The official sources do not establish whether a brand-new UID is represented by that object, null or an omitted entry; null/missing UID responses are deliberately not treated as blank progress. Confirm a first-ever player load on the provider before review. Cloud data is parsed by the existing shared save parser; incompatible versions use explicit reset confirmation rather than silently becoming a blank save.

Cloud writes are serialized and commit only after `onPersistentDataStored` acknowledges the loaded UID. The payload is bounded to 900,000 serialized UTF-8 bytes, below the documented 1 MiB per-game/player allowance. A timeout, failed send or abandoned pending operation poisons that UID for the lifetime of the SDK instance, preventing a late callback from acknowledging a later write after an A→B→A controller switch. Recovery requires a new screen/API instance and a new load. There is no silent local-storage fallback.

This is player-modifiable game progress, not trusted paid currency or backend entitlement storage. The candidate has no purchases, account backend, Firebase, third-party advertising, analytics, native modules or other platform SDKs. Shared local earned progression remains the authority for this standalone game. AirConsole-native breaks use the existing saved-round boundary and do not grant rewards.

## Provider steps still required

1. Finish the existing private record's artwork with a square cover and an actual 16:9 screenshot.
2. Upload the exact sealed ZIP and retain the provider's version identifier and processing result.
3. Verify actual paired-phone behavior, saved UID ownership, reconnect/master changes, pause/resume, independent languages, keyboard resource failures and cloud failures in AirConsole when the owner authorizes execution checks. Static source review and artifact audits do not establish native acceptance. The build targets Chrome 66 syntax and the entry graph avoids known newer runtime calls such as randomUUID, Object.hasOwn, flatMap, queueMicrotask and replaceChildren. Actual old-browser/device compatibility remains unverified.
4. Verify the integrated native breaks on the provider and resolve its required distribution choices. The owner authorized AirConsole-native ads on 6 December; the replacement source requests them at saved round boundaries, while the original 4 December ZIP remains a historical artifact without requests. Lifecycle callbacks suspend screen and phone input/audio until all independent pause causes clear.
5. Request review only after the required provider conditions are met, and verify a public listing before recording a public release.

Official references: [Quick start](https://developers.airconsole.com/quick-start), [API reference](https://airconsole.github.io/airconsole-api/), [device IDs and state](https://developers.airconsole.com/device-ids-and-state), [persistent player data](https://developers.airconsole.com/persisting-player-data), [review checklist](https://developers.airconsole.com/airconsole-checklist), [publishing](https://developers.airconsole.com/publishing-your-game). Contracts were reviewed on 4 December 2026; native execution remains unverified.
