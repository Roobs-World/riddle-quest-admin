# Standalone web release

`platforms/web/web` is the maintained public HTML5 target. It reuses the canonical local classic/daily game, its 180 classic riddles in 16 languages, local progression and achievements. The header discloses browser-local saves in all supported languages. The user's browser language selects the game language. Browser storage is required. The source also integrates recoverable Google identity, canonical hosted gameplay and recorded/live multiplayer, and server-verified Stripe purchases. These services remain disabled until their real [configuration and activation prerequisites](web-online-operations.md) are met. The current package is a guest-playable source candidate with dormant hosted modules, not a live payment deployment.

`WebLocalPort` owns storage and browser focus/visibility lifecycle. Google H5 Games Ads is optional and currently disabled; see the [API contract and activation prerequisites](google-h5-api.md). The game has no sound generator, and correctly declares sound off to optional advertising. During a future ad, lifecycle pause and media mute happen synchronously; focus/visibility still govern resume.

Use clean `deploy/web` and Node 24 with installed root dependencies:

```sh
node platforms/web/web/scripts/build-web.mjs
node scripts/release/run-platform-release.mjs web
```

The second command prepares a fresh release, running layout, source ownership, full content, locale, type, build and emitted-artifact checks. Packaging compares the ZIP's exact entries and decompressed bytes against the dependency inventory, then retains immutable ZIP/manifest receipts. No dependency installation, browser harness, tests or external write occurs.

The root `build:web` command retains its pre-existing multi-provider behavior. The standalone command is `build:standalone-web`, the platform release command is `release:web`, and its Vite mode is `web`.

Deploy only `platforms/web/web/build/dist` to a static HTTPS host; root owns the authorized Vercel project and external deployment. ZIP and manifest are siblings in `build`, with immutable copies in `.web-release-receipts`. Do not ship source, receipt files, credentials or another target. The candidate binds source HEAD, file hashes, content/dependency evidence, online configuration and ad configuration. Verify the public URL and the exact manifest/files after deployment before claiming it is live. Approval-gated ad behavior requires separate provider and hosted verification.

NoAdsGames, itch.io and other platform artifacts remain independent. There is no copied store ZIP or foreign runtime SDK in this target.

## Local navigation and phone keyboard

The 30 November physical Android Chrome pass of the older live source `0a64e94000a612fabade1222b3f23e1102dc78f9` found no menu exit during an unfinished puzzle and a duplicate letter grid alongside the native keyboard. The guest view now offers Back and Resume using existing translations. Navigation changes only the visible screen: the same authority retains the active puzzle, guesses, hints and in-memory draft. New Classic and Daily starts stay disabled while a saved run exists; the authority's existing replacement guard remains unchanged. A reload shows Resume for the saved run without changing the save schema or awarding anything.

Back blurs the native editor before unmounting it. The existing focus hook sees a null editor ref while the menu is visible; Resume remounts and focuses the editable answer, preserving its authority-owned draft. Coarse-pointer devices hide the optional Latin shortcut grid and retain the native input and Submit action. Fine-pointer desktop shortcuts remain available.

Build/type/artifact verification does not establish hosted acceptance. After root deploys the exact new candidate, verify Back, disabled mode starts and Resume against the phone's existing Daily save and 365 coins, including temporary draft entry/deletion, keyboard fit, rotation and resume. Do not reset or replace that save. Hosted identity, multiplayer, Stripe and advertising retain their independent activation gates.

The [exact navigation candidate receipt](evidence/local-navigation-candidate-2026-11-30.json) binds source `cddf5a60f67eba2f582a1ee2dcc41be92cc82f7c` to ZIP `fc9d6d7e8dda4e2163ab4045862f2fc89aefb8e26cc57b99e740a12c53cd13d8` (3,657,759 bytes / 395 runtime files). The clean-source release pipeline and independent review passed; the evidence commit is documentation only. Root deployment and the new phone acceptance remain pending.
