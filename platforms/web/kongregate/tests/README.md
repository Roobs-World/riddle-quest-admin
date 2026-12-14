# Local Kongregate browser fixture

After an owner-authorized test request, run from the repository root:

```sh
node platforms/web/kongregate/tests/fixture-server.mjs
```

Open `http://127.0.0.1:4178/`. The server reads the existing release artifact from `../build/dist`; it does not build or modify it. Only the served `index.html` receives a local SDK shim before the original entry script. All asset bytes remain unchanged. The fixture's CSP blocks external runtime requests, and it accepts only local hosts and read-only resource requests.

The visible controls exercise guest/Alpha/Beta identity changes, same-account renaming, frame reload, save/load failures and narrow/wide layout. The game uses real browser storage at this localhost origin. Diagnostics show progress summaries, SDK statistic calls, login requests and browser errors; they do not expose puzzle answers or credentials. Identity changes fire the SDK listener without replacing the iframe, so session replacement is exercised by production code.

The shim simulates SDK responses. A successful fixture test does **not** prove connection to Kongregate, delivery of statistics, a real login dialog, provider-hosted persistence or publication. Real background-tab visibility also needs a browser/host check; selecting a tab through an automation API does not establish that a visibility transition occurred.

The fixture lives outside production source, is not referenced by the build, and must never be copied into the upload ZIP. See the [recorded browser checks](../../../../docs/kongregate/browser-checks-2026-11-30.md).
