# Playgama Bridge release

## Current release checkpoint — 4 December 2026

The [authenticated release recheck](evidence/release-continuation-2026-12-04.json)
confirms that archive `cmx447epb15b9ie0hw1szglzz` remains processed and `PASSED`
with Bridge 2.4.4. The [public qualification page](https://playgama.ai/play/3iujclsuwbft6x)
is `ACTIVE` and `VISIBLE`, serving that exact archive. Its saved form and archive
are unchanged, so no replacement upload or repeated publication is needed.

Catalog release remains blocked: `catalogAvailable` is false and the submission
check returns `MODERATION_UNAVAILABLE`: “This game cannot be submitted to
moderation. Publish it to the sandbox instead”. The sandbox is already published;
this message does not call for another sandbox publication. Human certification
is still absent. Complete it using the provider-returned
[certification link](https://developer.playgama.com/qa-tool/cmx447epb15b9ie0hw1szglzz?mode=certification),
meet the qualification targets, then recheck eligibility. A human submits the
game for catalog moderation in the console once it becomes available.

The starter traffic campaign finished on 3 December. A separate share traffic
offer is available, but requires real published post links and a fresh explicit
approval before starting it. No additional traffic was requested. Qualification
play counts and target progress were not returned by these API reads; the
2 December figures remain a historical snapshot. This checkpoint ran no tests,
game harnesses, uploads or provider mutations.

The user-authorized `deploy/playgama` branch replaces the neutral review ZIP with a dedicated Bridge integration. The authenticated developer console created the **Riddle Quest** draft application `cmx2tw0o14lwxn50hu3s20hif` on 30 November 2026. The committed `playgama.config.json` binds local release receipts to that application and keeps the native `playgama` channel. Its project ID is release-receipt metadata, not an SDK initialization requirement. Launch URLs and top-level versus embedded placement do not restrict the game. A draft application and local package do not establish exact hosted acceptance, moderation approval, a sandbox link or a public listing.

## Scope

The game keeps Classic and Daily rounds, progression, hints, achievement collection and settings, with 140 curated riddles in each of 16 languages. Playgama's target-only content removes 40 entries with restricted war, political, religious or entertainment-name references; the shared source remains unchanged. The [content review](content-review-2026-11-30.md) records the exclusions and emitted-pack checks. Firebase cross-platform accounts/economy, online races, multiplayer, payments and notification-manager enrollment are absent. Newgrounds, Facebook, Reddit, Google ad tags and other target SDKs do not enter the emitted game.

The Playgama presentation includes an interactive first-run tutorial, replayable instructions and bundled SVG interface icons. Bridge `device.type` selects desktop controls or the touch letter grid while retaining native text input and IME. Licensed compressed music and sound effects have a player mute control, saved through Bridge separately from the shared game schema. Playback respects platform audio, pause, hidden/page lifecycle and account retirement. See [audio provenance](audio-assets.md). These implementations require provider and device observation before they can be reported as runtime acceptance.

This is a Playgama destination build. The official Bridge selects its adapter from the provider context; the game accepts the configured native channel and the official `qa_tool` adapter used for archive checks. It does not force production initialization inside the QA Tool. QA initialization does not establish native Playgama acceptance. Partner distribution choices and overlap with the user's other per-platform releases need to be settled in the portal before broader distribution.

## Official contract and real consumers

The [official setup guide](https://wiki.playgama.com/playgama/bridge-sdk/setup) recommends loading `https://bridge.playgama.com/v2/stable/playgama-bridge.js`. This build puts that CDN entry first among the HTML head scripts, without `async`, `defer` or dynamic injection, as required by [SDK startup step 2](https://wiki.playgama.com/playgama/bridge-sdk/api#required-steps). A small bootstrap awaits Bridge initialization before dynamically importing React, the game, styles and content. A localized failure/retry view does not start the game. The selected adapter is downloaded by the provider entry rather than bundling the universal adapter collection. Our typed port models the methods consumed by the game; no provider implementation is copied into source.

The current CDN reviewed on 2026-11-30 identifies itself as **2.4.4**. Source tag `v2.4.4` resolves to `f5c0072a119c84fa074d8ec3055ff8ca745410de`; its player-owned storage journal and account-change handling were inspected. The runtime requires version 2.4.4 or later within major version 2, plus the expected native methods. SDK review evidence is in `bridge-sdk-review.json`. The stable CDN and provider-owned downstream scripts remain mutable external dependencies; the local file audit does not certify their future bytes.

| Bridge API | Game consumer |
| --- | --- |
| `initialize` | Loads the source-bound Bridge config and awaits the official adapter selection before game loading. The configured native channel and official QA adapter are supported; QA observations remain labeled as QA. No forced platform, URL or embedding restriction is added. |
| `setGameLoadingProgress`, `platform.sendMessage('game_ready')` | Reports the first frame and completed save/content boot. Readiness is sent once per Bridge instance, only after the local game has loaded. |
| `platform.language` | Selects the bundled game locale through the shared 16-language resolver. |
| `device.type` | Mobile/tablet show touch letter shortcuts; desktop/TV retain native text and physical keyboard controls without the touch grid. |
| `platform.isPaused`, `platform.isAudioEnabled`, `PAUSE_STATE_CHANGED`, `AUDIO_STATE_CHANGED` | Pause input/round state and mute audio, also respecting visibility, pagehide, identity checks and pending ads. |
| `gameplay_started`, `gameplay_stopped` messages | Follow active round gameplay, pause/resume, waiting-for-continue, results and session retirement. |
| `level_completed`, `level_failed` messages | Sent only for wins/losses reported after the shared save gate commits. Skips are not reported as failed levels. |
| `player.isGuest`, `isAuthorized`, `id`, `name`, `isAuthorizationSupported`, `authorize` | Show the current profile and offer native login only through idle game settings, with the button disabled during a save. Retire the old game before authorization; rebuild from the new account's save afterward. |
| `platform.sdk.userService.getUser` | On the native channel, confirms public identity before storage operations and on focus, never reading an authentication token. The official QA adapter has no native user service, so QA uses Bridge player identity and keeps its storage scope separate. A changed native identity stops the old session. QA identity checks do not certify production login. |
| `storage.get`, `storage.set`, `storage.flush` | Load game save and mute preference together before play; persist meaningful game transitions and mute changes through Bridge. Keys include an immutable guest/user identity scope. No direct browser localStorage writes are added by this game. Completion requests an early flush without claiming a cloud-commit receipt. |
| `advertisement.isInterstitialSupported`, `showInterstitial`, `INTERSTITIAL_STATE_CHANGED` | At most one attempt when the player dismisses a saved win/loss result; never mid-riddle, on first launch, at arbitrary storage writes or for a skipped riddle. SDK-owned frequency rules decide whether to show or skip. |
| `platform.isExternalLinksAllowed` | Shows the existing privacy link only when the host permits external links. Provide the privacy URL in portal metadata when in-game links are prohibited. |

The current [storage contract](https://wiki.playgama.com/playgama/bridge-sdk/api/storage) owns the choice of local/cloud storage. Bridge 2.4.4 acknowledges a write after updating its cache/journal and synchronizes later. `flush()` requests early synchronization but does not expose an authoritative remote persistence receipt. This game's committed-result hook means the Bridge storage operation succeeded; it is not proof that another device already received the save. Existing-account and guest progress use different keys; the game never merges them. Cloud conflict resolution and retry timing remain provider behavior, not a new cross-device authority implemented here.

The [player contract](https://wiki.playgama.com/playgama/bridge-sdk/api/player) is optional capability-driven identity. The v2 public player API has no logout method, so none is invented. Users manage their portal login through Playgama. External native account changes retire the local session and require reload, preventing further writes using the old game state.

The [interstitial contract](https://wiki.playgama.com/playgama/bridge-sdk/api/advertisement/interstitial) requires natural pauses and native state handling. Automatic ad triggers are explicitly empty in the generated config. Rewarded, banner and advanced-banner ads are disabled. There is no ad completion reward, no extra coins and no claim that an attempted or failed ad was watched. A silent ad timeout fails the session rather than resuming play behind a possibly visible overlay. Platform pause/audio state must permit resumption before the result is dismissed.

No scoreboard ID, achievement ID, SaaS public token, payment product or notification template is fabricated. The native Playgama adapter does not provide a native achievement implementation; the universal Bridge's local achievement fallback is not a provider unlock and is not called. Additional leaderboards need real portal tags and enabled SaaS configuration before adding a legitimate scoreboard consumer. Current progress consumers are the actual saved result/lifecycle messages. No unused analytics, social, remote-config or multiplayer calls were added to inflate coverage; Bridge's optional analytics events and automatic notifications are disabled in this target config.

## Configure the real project

Reuse the connected organization's existing **Riddle Quest** application `cmx2tw0o14lwxn50hu3s20hif`, reported as engine `js` and state `DRAFT`. Do not create a duplicate application. `platforms/web/playgama/playgama.config.json` contains its verified identifier:

- `projectId`: the real developer-console project identifier. It binds the release receipt to its intended project; it is **not** a made-up Bridge `gameId` initialization parameter. The official native Bridge bootstrap gets its context from the host.
- `channel`: `playgama` for the native portal, or `playgama_sandbox` only for an actual provider sandbox. Sandbox is recorded as that channel and does not count as moderation approval or production publication.

The Vite plugin emits both source-bound HTML metadata and `playgama-bridge-config.json`. It rejects a startup import graph containing the engine, game modules or assets before SDK initialization. [Technical requirement 1.2.7](https://wiki.playgama.com/playgama/game-requirements/technical-requirements) prohibits restricting operation by the URL; the config therefore has no origin allowlist, and native capability/identity checks remain independent of the launch address. Neither contains private developer credentials. Preserve the reviewed ad policy and automatic Bridge adapter selection on upload.

## Build, audit and package

```sh
pnpm build:playgama
pnpm audit:playgama-artifact
pnpm check:playgama-config
pnpm release:playgama --dry-run
pnpm release:playgama
```

Build/audit can validate an unconfigured integration candidate. The config command and actual packaging fail before creating an upload-ready ZIP until real project metadata exists. The wrapper dry run validates the registered `platformApi` contract and describes the handoff without a build, upload or publication.

Packaging requires the same clean `deploy/playgama` source commit throughout. It takes an exclusive package lock; rebuilds the dedicated target; audits source ownership, resolved dependencies and final file hashes; verifies each ZIP member's bytes; and writes immutable hash-bound archive/manifest receipts. Runtime output is `platforms/web/playgama/build/dist/`; a successful configured handoff is `build/build-playgama.zip`. The 20 MB artifact budget is internal, not a claimed provider limit.

The emitted byte/dependency audit checks the source config and generated Bridge config, actual typed-port consumers, bundled release content, the first blocking Bridge script, deferred game resources, absence of foreign SDK/server/native modules and direct network/Google ad code. It also rejects source maps, credentials, non-runtime files and URL/frame launch-lock markers. CDN code remains remote; fixed adapter selection and hosted inspection are required in addition to this local audit.

TypeScript, source/layout boundaries, locale/content validation, production Vite build, artifact audit and release-wrapper dry run passed for the initial integration on 2026-11-30. Configuration/packaging then rejected the intentionally missing project ID. The original candidate contained 25 files and 2,001,825 bytes; startup-compliance build evidence is recorded separately in `startup-compliance-2026-11-30.md`. Those earlier integration tasks did not run tests or browser harnesses, or perform authenticated provider calls, uploads or publication. The later draft-application configuration supersedes their missing-project gate; it does not supersede the remaining hosted acceptance requirements.

The first [configured package](configured-package-2026-11-30.md) passed the local release command from clean source `595ae6f21cae7c0112a25eb6a9f554eb502f372b`: 29 runtime files / 2,004,305 unpacked bytes and a 1,037,142-byte immutable ZIP. Its exact manifest, hashes and remaining acceptance work are recorded with that evidence. No provider upload or publication occurred in the packaging task.

Before claiming hosted acceptance, inspect the **exact configured archive** inside the real project: Bridge channel and native readiness, guest and signed-in saves, reload/cloud continuity, external account changes, loss/win result ads and no-fill, hidden-tab audio/pause, native login cancellation, all locales/mobile layout and provider privacy requirements. Record actual provider processing/preview results and any moderation decision separately. Sandbox publication is a public test link; catalog publication and syndication are separate outcomes.

## Developer-cabinet MCP handoff

The [official MCP setup guide](https://wiki.playgama.com/playgama/mcp) documents `https://developer.playgama.com/api/mcp`. Prerequisites are a completed Playgama developer signup, a supported MCP client and a Bridge-integrated game (sandbox requires Bridge 2.2.0+). OAuth opens the developer console for account/organization review and authorization; there is no developer token to paste into this repository.

The documented Codex setup is:

```sh
codex mcp add 'playgama-developer-console' --url 'https://developer.playgama.com/api/mcp'
```

The console's [MCP page](https://developer.playgama.com/mcp) also provides client setup. The `playgama-developer-console` connection was authenticated on 30 November 2026. Root owns connection/account/upload work. Enumerate applications before creating another, then follow the selected application's `get_launch_steps`; `get_bridge_sdk_docs` and `get_game_checklist` provide current requirements. The official MCP supports project/edit/upload and sandbox work, but moderation submission is a human console action. A local release command performs none of those provider mutations.

Additional official references: [platform API](https://wiki.playgama.com/playgama/bridge-sdk/api/platform), [config](https://wiki.playgama.com/playgama/bridge-sdk/config), [current SDK source](https://github.com/Playgama/bridge/tree/v2.4.4), [game requirements](https://wiki.playgama.com/playgama/game-requirements).
