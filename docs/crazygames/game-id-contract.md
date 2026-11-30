# CrazyGames game ID configuration

Reviewed 30 November 2026. The official [User token contract](https://docs.crazygames.com/sdk/user/#get-user-token)
types `gameId` as a string and requires the server to compare the verified token's
claim with its configured game ID. Its numeric example is not a documented
numeric-only format. The documented source is the ID below the game's name in
Developer Portal. No mapping from a draft UUID, build UUID or iframe slug is
documented. No authentication ID has been verified for this game's draft.

## Application validation

`shared/auth/gameId.policy.json` under the CrazyGames platform owns one pattern
for browser configuration, backend admission and identity hashing, commerce
configuration, release preparation and leaderboard activation evidence. The
policy permits 1–128 Unicode code points and rejects whitespace, control/format
characters and unpaired surrogates. These are application bounds, not a claimed
provider format or maximum. Ordinary alphanumeric and punctuation characters
remain opaque. The value is never trimmed, parsed as a number, case-folded or
Unicode-normalized. A nonempty malformed value fails instead of being repaired.

The identity namespace continues hashing the exact game ID, a NUL separator and
the verified user ID. Rejecting control characters preserves the delimiter;
rejecting unpaired surrogates prevents UTF-8 replacement collisions. Existing
numeric identity hashes are unchanged. JWT verification still requires the
original exact `payload.gameId === gameId` equality, RS256 with `ingame-auth`, the
official JWKS, and bounded token lifetime. A syntactically valid configuration
cannot authenticate an unsigned, wrong-game or expired assertion.

A UUID-shaped string passing the syntax check does **not** establish that it is
the game's authentication ID. Keep the current ID unset until the portal label
or explicit provider confirmation identifies it. Never populate it from the
submission URL. Commerce and leaderboard activation still require their existing
provider configuration and evidence; this syntax correction enables neither.

## Artifact boundary

The previously uploaded setup candidate remains sealed at source
`ff5605b55a3c2421f1df2e3da0a34d4c560d5813`. It does not acquire this source change.
No configuration, deployment, upload or publication follows from the correction.
Once the actual authentication ID is known, configure both ends identically,
create a new source-bound release, and verify its hosted signed-in behavior.

[Build and preservation evidence](game-id-validation-2026-11-30.md) records this correction.
