# Testing 29 desktop Facebook host acceptance — 29 November 2026

Exact Testing **29**, bundle **30115973488010814**, ran in the existing Chrome Facebook session. The game frame used `/instant-bundle/2143220529953108/30115973488010814/index.html`. The [artifact acceptance](facebook-testing-version-29-2026-11-29.json) binds source `afa778b3e` and archive SHA-256 `5a2bdf89766e847096208600c684138e5751a41fc86d57cb7e0121c3c6e0c4e2`; this session supplies separate, bounded UI acceptance. The [sanitized observation record](facebook-web-host-version-29-2026-11-29.json) contains exact observation times and limits.

Chrome DevTools could not establish its connection in two 60-second attempts. The existing connected Chrome CUA extension provided the normal personal-profile session without an account/profile switch or browser restart. Verification used one newly created game tab and one temporary blank tab; all pre-existing tabs were preserved.

## Accepted behavior

- After one ordinary reload, startup reached Let's Play and restored Classic with **1,610 coins** and the eye-patterned-feathers riddle. Physical **A** entered the first answer cell, and physical **Backspace** cleared it. No guess was submitted.
- Profile exposed Edit, had no avatar-upload input or provider iframe, and closed normally.
- At **01:28:37.973 UTC**, Activity's real Meta convenience overlays occupied a **300 × 64 px** surface. The picture frame measured **48 × 48 px** at `(0, 8)`; the name frame measured **244 × 64 px** at `(56, 0)`. Both had title `Profile`, `tabIndex=-1`, and block display. Closing the surface removed both owned iframe elements. This accepts the new frame sizing in the actual host; no Meta overlay content was read.
- Play with friends opened the native chooser. No recipient was selected and no invitation was sent. The chooser's explicit Close icon dismissed it at **01:30:03.431 UTC**. Reopening multiplayer restored enabled Play with friends and Find opponent controls by **01:30:14.927 UTC**.
- By **01:30:23.550 UTC**, Settings showed enabled **Follow our page**, **Join our group**, and **Add to home screen** actions after eligibility settled. None was invoked.
- Normal in-game **Quit game** reached `/gaming/play/` with **zero game iframes** at **01:30:39.825 UTC**. Both owned verification tabs were then closed.

## Remaining observations and limits

The first load remained at **Loading 100%** in a visible document at **01:27:25.906 UTC**. One normal reload recovered. The cause was not established, so this is successful startup after recovery rather than an unconditional first-load pass.

Escape closed the underlying race while the native chooser remained open and intercepted game pointer input. The explicit native Close control was required. Controls recovered afterward. This does not establish Escape-based native cancellation, social delivery, recipient acceptance or multiplayer completion.

Opening the temporary blank tab did not produce an observed hidden state: the game's document still reported `visible` at **01:30:29.651 UTC**. Genuine hidden/resume acceptance remains open. No lifecycle event or browser visibility was simulated.

No new reward was earned and no post-Quit relaunch occurred. Normal exit does not establish a new durable-progress write. Runtime SDK version was not separately read. These checks do not accept payments, subscriber ad suppression, notification delivery, deletion, real social delivery or the entire submission matrix.

No SDK override, Firebase/configuration/provider-server change, Production promotion, publication or review submission occurred. The JSON is a sanitized transcription of direct tool observations, not an independently returned provider receipt. Raw launch query strings and social identities are excluded.
