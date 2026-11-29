# Riddle Quest

A word game with a Reddit Devvit Web client, isolated web targets and an Android app. This owner-requested `reddit` checkout starts from the `web` branch; `pnpm build` and `pnpm build:web` build Reddit.

Facebook and Jest gaming-platform clients and release commands are removed from this checkout. Their existing backend integrations and three server-imported contracts remain unchanged. Jest unit-test tooling remains available. See [platform source ownership](docs/common/architecture/platform-layout.md).

Start with the [documentation index](docs/README.md) or the [project setup and development guide](docs/common/project/README.md).

Optimise web images with `node scripts/web/optimize-media.mjs --write`.
