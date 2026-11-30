# SlowDen hosted submission

```sh
pnpm release:slowden
```

The release router now prepares a hosted-URL record. It does not produce the old
neutral review ZIP. The command fetches the selected game and its 25 runtime files,
requires exact byte counts and SHA-256 digests, checks entry framing headers and
advertising-disabled metadata, and verifies the existing cover. It writes
`platforms/web/slowden/build/hosted-submission.json` locally. It sends no form,
email, login, purchase or publication request. No dependencies or test harness are
needed for this command.

[Official API contract](api-contract.md) records the provider-specific requirements.
[Current preparation evidence](preparation-2026-11-30.md) separates local readiness
from the portal observation. The form was sent once and acknowledged; public
publication remains unverified. No owner approval remains, and another release
preparation must not be mistaken for permission to send a duplicate submission.

## Selected hosted release

The form uses **https://riddle-quest-web.vercel.app/**. The dedicated branch owns
its submission contract and immutable file inventory; the maintained `deploy/web`
branch owns the canonical game runtime. No copy of the game, invented adapter or
neutral ZIP is distributed through this route.

- Runtime source: `0a64e94000a612fabade1222b3f23e1102dc78f9`.
- Web evidence branch revision: `65c52490b4505b47ec0f59962354cef22a40568d`.
- Vercel deployment: `dpl_B8b6YjZpTKiyik4SjN5x7RMKdsHF`.
- Candidate SHA-256: `a09867ab9a23043611fe163da3421c29075241fba319f22475037be00eb86ea4`.
- Runtime inventory: 25 files, 1,991,272 bytes.

This edition offers Classic/Daily solo play and local progress in 16 languages.
It has no accounts, multiplayer, cloud saves, commerce or enabled advertisements.
The existing itch.io gameplay cover is selected by public URL and digest; its
itch.io header is distinct from the web edition. It is not a new generated image.

The alias is mutable: re-run preparation before every submission and review any
changed hashes. An updated game requires an explicit new inventory backed by the
canonical web deployment evidence. A matching static inventory does not establish
browser gameplay, framed storage behavior, provider acceptance or publication.

