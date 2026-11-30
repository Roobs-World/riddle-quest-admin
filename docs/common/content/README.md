# Bundled local-game content

The Kongregate branch carries its content and compilation tools without requiring a backend project. `src/content/catalog/source` contains the reviewed English seed, canonical source and ordering documents. `src/content/catalog/translations` contains the 15 translated bundles. The compiler in `scripts/content` validates these inputs against the committed runtime document in `src/content/generated/youtube-content-v1.json`.

Run `pnpm check:content` to check the release content without generating puzzles or calling an external service. The production build invokes this check before bundling content. The small engineering fixture under `src/content/catalog/fixtures` is used by type checking and unit tests; production uses the full release document.

The original content filename, riddle identifiers and content/save versions are preserved to avoid invalidating progress. The `youtube` names describe historical file contracts, not an active YouTube integration. Do not substitute the engineering fixture for a release pack or call an AI service from the game.

The [content audit](evidence/local-content-v1.audit.json) records the input hashes and translation checks. Relocating inputs must preserve their bytes and the runtime content hash.
