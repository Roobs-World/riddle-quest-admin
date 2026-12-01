# Playgama content curation — 30 November 2026

The Playgama target now selects **140 riddles in each of 16 locales**, excluding
40 canonical IDs from every locale pack, Classic order and Daily schedule.
The shared canonical content and the content selected by other targets are
unchanged. This is a source curation result; provider review remains separate.

## Reviewed inputs and scope

- Requirements: [Playgama Content Requirements, 4.1 and 4.2](https://wiki.playgama.com/playgama/game-requirements/content-requirements.md),
  retrieved during the current 30 November checklist review. Rules 4.1.2 and
  4.1.3 cover political/conflict/war references and religious references;
  4.2.3 covers other parties' entertainment names, brands and characters.
- Canonical document: [`src/content/generated/youtube-content-v1.json`](../../src/content/generated/youtube-content-v1.json),
  version `youtube-content-v1-c9d7fda289aaeb84`, SHA-256
  `0c78fe40c02afe2ff4937632e658c701a4c1963bd9972d0f4d762dda33f4d020`.
- All 180 English questions and answers were read for restricted themes. All
  2,880 locale records were structurally inspected and screened with
  locale-specific political, conflict, religious and other restricted-content
  terms. Matched text and borderline retained historical questions were read
  in context. The exact term patterns and per-locale findings are recorded in
  [screening evidence](evidence/content-review-2026-11-30.json).
- The follow-up 4.2.3 pass excludes all film/work/character/studio/award and
  recording-artist/label name questions. It also conservatively excludes the
  Foley surname and Lumière family-name questions. All 672 translations of
  the surviving 15 film-terminology and 27 music-terminology riddles were read
  for entertainment names. Other categories contain neutral geography,
  archaeology, science and everyday objects, without entertainment references.
- This is a bounded editorial screen, not native-speaker proofreading or a
  provider acceptance claim. New source bytes cannot silently inherit this
  review: the target fails before building until its source digest is reviewed.

The localized screen caught `race:film:29`, whose English text names *The General*
but whose Japanese translation explicitly names the American Civil War and
whose Italian title explicitly mentions war. Its entire canonical ID is removed
in all locales, keeping a single shared Classic/Daily identity set.

## Exclusions

The build consumes the target-owned
[review manifest](../../platforms/web/playgama/content/reviewed-content.json).
It contains the source digest and individual reasons; it is not shipped inside
the game. The following list groups those decisions without reproducing the
removed question text.

| Canonical IDs | Rule | Reason |
| --- | --- | --- |
| `race:history:01`, `04`, `06`, `07`, `10`, `15`, `17`, `18`, `19`, `20`, `25`, `27`, `30` | 4.1.2 | Named rulers/leaders, imperial or political institutions, policies, political transition or unification. The shortened numbers in this row share the `race:history:` prefix. |
| `race:history:05`, `08`, `13`, `16`, `24`, `26` | 4.1.2 | Raids, warrior society, wars, battles or military fleet. |
| `race:history:12`, `28` | 4.1.3 | Religious reformer and religious monument. |
| `race:geography:12` | 4.1.2 | Named government development policy. |
| `race:music:27` | 4.1.3 | Explicit religious/cultural identity reference; conservatively excluded under the broad wording. |
| `race:film:08`, `29` | 4.1.2, 4.2.3 | Explicit war names or translated war references, and named films/characters/performers. |
| `race:film:01`–`07`, `09`, `10`, `18`, `21`, `28`, `30` | 4.2.3 | Movie, character, studio, award, performer or cinema-industry name references. |
| `race:music:12`, `17` | 4.2.3 | Recording artist, record-label and group names. |

Neutral geographic facts, archaeology, musical terminology, scientific terms
and everyday-object riddles remain. Ancient civilizations, capitals, buildings
and coinage are retained where the question makes no explicit claim about a
leader, political policy, conflict or religion. The Apollo space programme and
ordinary calendar dating are treated in their scientific/historical context.
Biological reproduction is not sexual or erotic content. The film category now
contains only generic techniques, production roles and terminology; no named
film, character, studio or performer trivia remains. Music retains instruments,
forms, genres, voice types, technique and historical periods. Substring matches in words for a postage stamp,
neurons, orchestral terminology and moving tectonic plates are false positives.

## Generated result and compatibility

| Property | Result |
| --- | --- |
| Content version | `playgama-content-v1-77a775b92a5d007a` |
| Filtered document SHA-256 | `065382afc6c6602ab004805141432598ff2b9b4dae78146232cf5fb9a8c99ba9` |
| Classic riddles | 140: 43 easy, 48 medium, 49 hard |
| Daily schedule | Existing one segment and start date; 140 surviving IDs in original relative order |
| Locales | `en es pt fr de ja ko hi ru tr ar id it nl pl vi` |
| Retained localized records | 2,240; retained text, answers and fingerprints unchanged |
| Removed localized records | 640 |

[`playgamaContent.ts`](../../platforms/web/playgama/tooling/playgamaContent.ts)
generates `platforms/web/playgama/build/content/playgama-content-v1.json`. The
existing repository ignore rule excludes this generated file. The Vite target
hook selects it only for Playgama; the existing shared locale splitter and
schema-v1 runtime parser remain canonical. No runtime filtering is used.

The content version is deterministic from the reviewed canonical digest and
sorted exclusion IDs, rather than the build time. Its distinct value lets the
existing save restoration detect the content change. Existing active-game
validation checks the surviving canonical riddle and content schedule before
resuming it; a removed or mismatched active riddle enters the existing recovery
path. No save schema or provider storage implementation changes are introduced.

## Build and package enforcement

1. The target generator verifies the reviewed source digest, exact locale and
   canonical ID coverage, nonempty filtered Classic/Daily orders and schedule
   references before selecting the content file.
2. The ordinary locale splitter encrypts only the filtered packs and emits the
   ordinary content manifest with the filtered version, hash and counts.
3. [`audit-playgama-content.mjs`](../../platforms/web/playgama/scripts/audit-playgama-content.mjs)
   is called by the existing Playgama artifact/package audit. It binds the
   manifest to the deterministic filtered source, requires exactly one emitted
   protected pack per locale, decrypts all 16 chunks and compares each complete
   record set with that source. Unexpected or extra protected packs fail.
4. The audit additionally searches every emitted text asset for excluded IDs or
   complete excluded localized question text. The existing dependency/file
   inventory audit binds these inspected bytes to the package.

Source generation and structural audit completed during implementation and
`git diff --check` passed. No tests, browser harness or full target build were
run for this content change in isolation. The parent release task owns the
combined build, emitted-byte audit, upload and hosted verification.
