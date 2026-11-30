# Riddle Quest for itch.io

Standalone HTML5 edition of Riddle Quest, maintained on `itch-release`.

**Play:** https://roobsworld.itch.io/riddle-quest

Play Classic riddles or the Daily challenge with keyboard or touch controls. All content ships with the game. Progress stays in the current browser; there are no accounts, ads, purchases or external game SDKs in this edition.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm release:itch
```

Packaging requires a clean `itch-release` commit and writes `platforms/web/itch/build/build-itch.zip`. Upload it as an HTML game. Packaging does not publish a project.

See [release operations](docs/itch/itch-release.md), [listing text](docs/itch/store-listing.md) and the [documentation index](docs/README.md).
