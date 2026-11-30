# Riddle Quest for Kongregate

This branch contains the Kongregate HTML5 game: Classic and Daily riddles, local progress, earned coins and hints, Kongregate sign-in and progress statistics.

The owner requested `kongregate-release` as an isolated branch from the existing Kongregate implementation. Other platform projects and deployment tools are removed here. Their history and deployments are preserved on their existing branches.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm release:kongregate
```

The release command creates `platforms/web/kongregate/build/build-kongregate.zip` and its source/hash manifest. It does not publish the game. Kongregate developer approval, an accepted upload agreement, hosted-preview verification and game approval precede publication.

The official SDK requires a Kongregate preview or game frame. A standalone localhost page is not a working provider connection. Progress is saved only in the browser, separately for guests and each Kongregate account; it does not sync across devices.

See the [documentation index](docs/README.md), [release procedure](docs/kongregate/kongregate-release.md) and [listing draft](docs/kongregate/store-listing.md).
