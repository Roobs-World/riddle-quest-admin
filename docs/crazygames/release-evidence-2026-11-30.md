# CrazyGames SDK candidate — 30 November 2026

The dedicated `deploy/crazygames` branch replaces its earlier neutral review ZIP
with the official SDK v3 integration described in
[the release contract](crazygames-release.md).

## Immutable candidate

| Field | Value |
| --- | --- |
| Source commit | `6a333b104828791927fd2012ae212c60fbf81d2e` |
| ZIP SHA-256 | `f58ae339ba28535f995ec74ce6861e1cea8243a010e035a030a72f49e055eb7a` |
| ZIP bytes | 1,031,552 |
| Runtime files | 24 |
| Runtime bytes | 1,993,231 |
| Content SHA-256 | `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020` |
| Dependency evidence SHA-256 | `e5f89d55ef5cdeff6cfd1d27b66a97e7088d7ed0c89d837c80f0366412f77cd4` |

Upload artifact:
`platforms/web/crazygames/build/build-crazygames.zip`.
The adjacent JSON manifest binds every file. The immutable copy and receipt are
under `build/.crazygames-release-receipts/`; they are ignored local artifacts,
not source or hosted proof.

## Checks actually completed

`pnpm release:crazygames` passed the target boundary/layout checks, full release
content audit, locale audit, TypeScript build, Vite production build, emitted
module/file inventory, credential and foreign-SDK audit, ZIP inventory match and
clean-source guards. It includes the complete audited 16-language content and
180 classic riddles.

The release log is `/tmp/riddle-quest-crazygames-release-20261130.log`, SHA-256
`fce353b71677babf84bf4417a729d5e3162483e7a4315f7d0298b2184b2a1cd9`.
No unit suite, browser harness, device check or hosted gameplay verification ran.

## External work remains

No account, upload, submission, platform selection or public release is claimed
by this evidence. The Developer Portal must select SDK Data Module progress save
before the candidate can load/save in the provider runtime. Native account,
cloud save, ad and lifecycle behavior still need exact-candidate hosted
acceptance. Basic Launch has no advertising monetization. Full Launch requires
provider selection and review.

This candidate retains classic/daily solo play; it does not add the other
platforms' Firebase account/economy, multiplayer, commerce or notifications.
