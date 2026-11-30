# CrazyGames SDK candidate — 30 November 2026

The dedicated `deploy/crazygames` branch replaces its earlier neutral review ZIP
with the official SDK v3 integration described in
[the release contract](crazygames-release.md).

## Immutable candidate

| Field | Value |
| --- | --- |
| Source commit | `242e5025ed82a2084603f6a4c51dc4c91ae44c52` |
| ZIP SHA-256 | `2b008e40b8a312e1e61d420e80419cc4cf31b321b7f17189113ab54cc9bb9fde` |
| ZIP bytes | 1,031,182 |
| Runtime files | 24 |
| Runtime bytes | 1,993,257 |
| Content SHA-256 | `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020` |
| Dependency evidence SHA-256 | `f5d1c57e5459b5e952f15bcc31fc902fef3ec663b2f514c982a6b7fec44582f3` |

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

The release log is `/tmp/riddle-quest-crazygames-release-audio-20261130.log`, SHA-256
`e81c6cbf50a8a095a2715e5977b0a709f6270a815ecf8f1ae41bbcab1f780b9c`.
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

## Audio timing revision

This candidate supersedes source `6a333b104828791927fd2012ae212c60fbf81d2e`
and ZIP `f58ae339ba28535f995ec74ce6861e1cea8243a010e035a030a72f49e055eb7a`.
Both immutable receipts remain available locally. Interaction pauses while an
ad request is pending; audio now mutes on `adStarted`, following the official
[advertising requirements](https://docs.crazygames.com/requirements/ads/).
Mute changes propagate even while the game is paused; unmute waits for resume.
Completion and error restore the current host, visibility and session state.
The production build and artifact audit passed again after this change.
