# SDK-local capabilities missing from the support inventory

The game incorrectly required `getSupportedAPIs()` entries before enabling overlay views and subscribing to context-change events. The current SDK does not list those methods, although it implements them. The overlay false negative was reproduced in actual Facebook WEB; the context subscription false negative was reproduced through the public bootstrap seam.

## Native finding on Testing27

At 00:55:03.834 UTC, exact bundle `29926171390301542` exposed all eight documented overlay factory/manager functions while advertising no overlay names. At 00:56:05.257 UTC, one bounded diagnostic used the real SDK file factory with the bundled `facebook-overlays/profile.xml` and application-owned `{photoState: "visible"}`. It created the view in 869ms, showed it in 873ms, updated photo visibility to hidden in 1179ms, and showed the updated view in 1181ms. SDK lifecycle states progressed through ready, rendered, update-ready and rendered. No SDK function or app setting was modified, and no raw profile fields or iframe content were read.

The temporary surface and owned views were removed by 00:56:06.439 UTC. Normal game Quit reached Gaming with zero game iframes by 00:57:33.424 UTC, and the owned tab was closed. This proves the actual file-factory/show/update path worked despite the missing list entries. It is diagnostic API execution, not acceptance of the game's then-disabled normal overlay UI or every factory variant.

The session still reported `environment_type=standard`. Therefore the earlier combination of that marker and missing support-list entries does **not** establish that overlays are unavailable. No setting change or extra Advanced-access grant was required for this successful probe. The dashboard/runtime labeling discrepancy remains a separate observation.

## Primary-source explanation and bounded correction

The [official SDK8.0](https://connect.facebook.net/en_US/fbinstant.8.0.js), fetched publicly on 29 November at 00:55:18.729232 UTC, contains a finite support inventory that never emits overlay names. All eight overlay functions are exported separately. Factories use Meta-owned iframe rendering, the custom-event handler uses one SDK callback slot, and the inventory returns the SDK's registered-view map. None checks the advertised list.

The same source omits `onContextChange`. Registration attaches to the SDK-local event emitter initialized during bootstrap. A host context update changes the SDK context and then notifies subscribers; registering this callback is not a host permission or native-dialog request.

The [general API guide](https://developers.facebook.com/documentation/games/build/zero-permissions/api-reference) recommends the advertised list for optional features and does not spell out these exceptions. Callable admission here is an inference supported by the version-specific implementation and actual overlay outcome, not a claim that the general guidance never applies. The loaded bundle's `fbinstant.js/od-sdk` response was not byte-compared with the public SDK; an unauthenticated fetch returned404. Native execution independently establishes the observed overlay behavior.

The correction is limited to:

- Overlay factory selection, custom-event registration and inventory lookup use callable presence. Convenience factories remain preferred; generic factories retain their existing order.
- Native-social composition can subscribe to callable `onContextChange` without a missing list entry. Retired callbacks remain inert; cancellation is not treated as a context switch.
- Existing age eligibility, private-surface ownership, one-shot image recovery, cancellation and the eight-second UI timeout remain in place. Missing methods and failed rendering still fall back.

Other feature gates were not changed. Public SDK source also omits `setSessionData`, `logEvent`, community methods and haptics, but these perform host messages, telemetry or native actions. They require separate contract/outcome assessment; function presence alone is not proof of transport acceptance or product eligibility. These remain specific follow-up items under the full API objective.

## Regression evidence

The overlay unit regression failed when a callable factory with an empty advertised list produced no capability. Its new behavior also tests photo-error routing and retirement of a pending replacement frame while preserving an unrelated surface. The context regression failed when a callable listener with no advertised entry produced no subscription; it now verifies delivered changes and inert callbacks after retirement.

Final focused verification: **95 tests in three suites, 0.309 seconds**, shared TypeScript passed. The built browser regression first failed waiting for the unadvertised generic profile to appear, then passed after the fix. The combined final regression passed **one test in 40.384 seconds**, including generic update/replacement and external context reconciliation with both advertised names omitted. These are injected-SDK tests, separate from the actual native probe. Independent review found no actionable defect. Historical screenshot fixtures were restored byte-for-byte.

```sh
pnpm exec jest --runInBand --runTestsByPath platforms/web/facebook/src/__tests__/FacebookGenericOverlays.test.ts platforms/web/facebook/src/__tests__/FacebookOverlayCapability.test.ts platforms/web/facebook/src/__tests__/FacebookPlatformBootstrap.test.ts
pnpm check:types:shared
PORTAL_BROWSER_TESTS=1 FACEBOOK_BROWSER_CONTEXT_CHALLENGES=1 pnpm exec jest --runInBand platforms/web/facebook/src/__tests__/facebookBrowser.jest-playwright.test.ts
```

| Evidence | SHA-256 |
| --- | --- |
| Official SDK8.0, 621820 bytes | `c201bb140ef0e56e1a735263a9dedcc4e61ab6d2d35b59ec13682c0c6a8c6ab3` |
| Support inventory module | `fd934b9b0e2c81762e3affd8500eb62efa55c675b656c76f832bf022131a5347` |
| Overlay module | `7fe8cf888e49769048d4ac4fe8139abef6430defa038167c84df029b03307912` |
| Local context event module | `f1bcea70c9f138d4a9576aeac6076fb8076c50cc4bca8eb3b9c5bf9cc8d7cb4b` |
| Native overlay probe | `5fb51cc8f470b72159e59aadca5804e01e2b7781c2db8fd9650d1d15071a7843` |
| Overlay unit RED | `29c37ef05e76bf22818ff5ae8850bcf05deb9fa11e57479fa13aa8d33145cf3d` |
| Context unit RED | `c3c85f64c57f7764ab6c2724029c17a7baaacd4f4491f59821c643185382575c` |
| Final focused tests | `173b528ded5827da6c9ddada9e5214feb373665658b6a8b65dbdc11aef25d794` |
| Browser RED | `38ec595f495cadaf870963ed1b9481a2cb40c3f21783c1b604c255c0bdc23ded` |
| Final combined browser regression | `0e1bbb152671e217a416e553eef1ec50ecea357bdf003d52d7babb6521fdc99e` |

Firebase, its configuration and provider server modules remain unchanged. No social delivery, payment, account change, Production promotion, publication or review submission occurred.
