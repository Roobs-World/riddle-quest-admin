# Jest riddle-loading alert — 4 December 2026

Two handled `play_host/loadRiddle` errors were reported at 20:47:14 and
20:47:34 UTC on the current public Jest release,
`1.0.0-dev.20261130120040.d2ca060812b0.d5b8c9d7`.
The issue remained unresolved in the late 4 December read-only check.
[Sanitized evidence](evidence/riddle-loading-alert-2026-12-04.json)
retains the observation scope and source references.

The exact deployed frame maps to `mapRiddleResponse`: it rejects a response
containing an error or lacking its first riddle. The response is redacted, so
the cause, affected game mode and extent of player impact are not established.
This records a riddle-load rejection, not evidence of a general crash or outage.

The existing monitoring worker
[claimed the issue at 21:00:20 UTC](https://github.com/Grindhead/riddle-quest/commit/9ab0429476af1083eb1fdc6540ba4102de0982ad).
That claim commit changes no files and has no repair PR on its observed branch.
It must not be described as a fix. Continue that investigation rather than
starting a duplicate repair; any later change retains the existing main-branch,
deployed-version and deployment-authority requirements.

The public Jest release and its earlier dated Simulator evidence remain in the
tracker. No new build, test, reproduction, activation or resolution occurred in
this triage. The alert does not establish a blocker for unrelated platform
integration work.
