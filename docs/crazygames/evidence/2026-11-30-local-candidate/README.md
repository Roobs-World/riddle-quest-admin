# Exact CrazyGames candidate: local browser observations

Verified 2026-11-30 using ordinary CUA Chrome interactions, with the official CrazyGames SDK in its documented local environment. No test harness, fake SDK, injected game state or source-code edits were used. The provider submission portal and deployment tracker were not touched.

## Artifact identity

- Runtime source: `242e5025ed82a2084603f6a4c51dc4c91ae44c52`.
- ZIP: `platforms/web/crazygames/build/build-crazygames.zip`.
- ZIP SHA-256: `2b008e40b8a312e1e61d420e80419cc4cf31b321b7f17189113ab54cc9bb9fde`.
- Every one of the 24 served `build/dist` files matched the archive receipt's recorded SHA-256 before serving.
- Served those exact files temporarily at `http://127.0.0.1:8893/`; the server was stopped afterward.

## Observed journey

1. Initial load reached the English Riddle Quest menu with 300 coins, Classic 1/180, Daily and Progress. Basic onboarding was the visible “Choose a puzzle: Classic · Daily” banner, plus the riddle prompt and “Type your answer” input. No separate tutorial was observed.
2. A timed reload reached the visible, usable Classic button in **344 ms**, measured around navigation and the visible-button wait. This is local Chrome reload timing, not a cold network, throttled mobile or hosted performance measurement.
3. At the normal 1853×871 desktop viewport, selected Classic, entered ROME for the Augustus/Roman-city clue, and submitted. The official SDK displayed “A midgame ad would appear here”, then returned to Solved: 1 attempt, 65 coins, 100 XP and three initial achievements. Continue returned to Classic 2/180 with 365 coins.
4. At a temporary 390×844 viewport, the menu and classic gameplay fit without clipped controls. Entered NILE for the Egypt river clue and submitted. The SDK's local ad simulation returned to Solved: 1 attempt, 25 coins, 100 XP. Continue returned to Classic 3/180 with 390 coins.
5. Reopened the same local URL in a fresh tab and observed restored Classic 3/180 and 390 coins. Captured console error/warning queries returned empty arrays after startup, gameplay and restoration.
6. Reset the temporary viewport override and closed both temporary verification tabs.

No blocking defect was observed in this checked path. One automation wait initially used the wrong expected victory heading (“Victory!” instead of the actual “Solved!”); it timed out in the tool, while the game had already completed successfully. This was not an application error.

## Limits

This establishes local playability and responsive layout for the exact bytes, not hosted CrazyGames acceptance, production authentication/cloud synchronization, live ads/revenue, cold-load performance or a physical Android/iOS-device result. The SDK's local User1 identity and ad overlay are provider simulation. Sound output was not exercised because this candidate's checked flow emits no audible game sound. The user separately confirmed another person completed a playtest; this report does not independently verify that person's session.

## Screenshots

- [Desktop solved round](desktop-solved.jpg)
- [Desktop restored progress](desktop-restored.jpg)
- [Mobile menu](mobile-menu.jpg)
- [Mobile classic input](mobile-classic.jpg)
- [Mobile solved round](mobile-solved.jpg)

![Desktop solved round](desktop-solved.jpg)

![Mobile classic input](mobile-classic.jpg)
