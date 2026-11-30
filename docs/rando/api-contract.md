# Rando.gg hosted-URL contract

Reviewed 30 November 2026. The official [submission page](https://rando.gg/submit)
accepts a game name and an HTTPS URL that loads an embeddable HTML5 game. The game
stays on its developer's host; Rando does not copy its files. Name/studio, email
and notes are available, with no developer account or API key required by the form.

The published route documents no required runtime SDK or game-facing identity,
saves, commerce, advertising or lifecycle API. This is a conclusion limited to
the current hosted-URL submission contract, not a claim about hidden services.
A platform adapter would have no supported API consumer, so this branch uses the
canonical browser-local runtime without inventing one.

The host must allow framing. Rando checks the URL, response framing headers and
actual game behavior, then reviews the result. Its FAQ says review usually takes
a few days. A local ZIP, successful URL fetch or form click is not acceptance.
Keep the actual response and public page separate in release evidence.

Submission is free and nonexclusive; the developer keeps hosting control and can
request removal. The [privacy policy](https://rando.gg/privacy) says games found
serving advertisements may be removed. The selected artifact excludes enabled
advertising and purchases. No analytics or SDK from Rando is added to the game.
