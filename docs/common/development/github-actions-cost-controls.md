# GitHub Actions controls

This Kongregate-only branch removes the inherited multi-platform workflows. Commits and pushes do not run hosted verification or deployment jobs.

Use local builds and artifact audits. Do not enable repository Actions, add automatic triggers or start hosted runners without explicit owner authorization. Any future workflow must remain manual-only, default its `confirm_runner_usage` input to false, require that confirmation on every job, restrict the authorized branch and use finite timeouts.

Packaging and public publication remain separate. A successful local command is not evidence that Kongregate accepted or published a game.
