# Riddle Quest

A native Android edition of Riddle Quest using Expo, on the `android-expo` branch based on `web`.

```bash
pnpm install --frozen-lockfile
pnpm android   # build and run the native Expo development client
pnpm start     # start Metro for an installed development build
pnpm build     # create a standalone verification APK
```

See the [Expo branch guide](docs/android/expo-branch.md) for prerequisites, build output and the native integrations that require a development build instead of Expo Go.

Start with the [documentation index](docs/README.md) or the [project setup and development guide](docs/common/project/README.md).

Optimise web images with `node scripts/web/optimize-media.mjs --write`.
