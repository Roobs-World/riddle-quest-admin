# Daily update drafts with chat approval

The owner requested a daily Riddle Quest update for **Roobs World**, with each post
approved in the existing chat before publication. The verified destination is the
Roobs World **Facebook Page, ID `780398588501222`**, in
[Meta Business Suite](https://business.facebook.com/latest/home?asset_id=780398588501222).
This is separate from the Riddle Quest Facebook Page and the Roobs World Limited
business portfolio. No Instagram destination is configured.

The proposed default is **18:00 Europe/London each day**; the owner specified the
account and review channel but did not specify a time. The cron command requests a
draft in that chat. It has no publishing operation or social credentials.
Publication happens only after the owner approves the exact draft and destination.

On 29 November 2026 the local cron job was installed and read back with the
existing unrelated job preserved. The owner approved the first exact draft in
chat; Meta confirmed the [Roobs World update](https://business.facebook.com/latest/insights/object_insights/?asset_id=780398588501222&content_id=122146917993097774)
published at 12:05 UK time. Its private publication receipt prevents another
request for that date. The next eligible draft is 30 November at 18:00 UK time.
Configuration validation and static review passed; end-to-end scheduled chat
delivery has not yet been checked. See the [sanitized installation receipt](evidence/daily-updates-2026-11-29.json).

## What runs

[`queue_daily_draft.py`](../../../tooling/daily-updates/queue_daily_draft.py) uses
Python 3.9+ standard-library modules on Linux and the installed Codex CLI. The CLI
contract was inspected on version `0.172.0`:

```text
codex queue --thread <existing-session-UUID> --message <draft-request> --resume
```

The runner holds an exclusive file lock and first checks for a private same-date
draft receipt. A matching `date` and `page_id` with status `published`,
`awaiting_approval` or `no_new_updates` skips all daemon and queue operations.
Malformed, mismatched or uncertain draft state stops the run for reconciliation.
Otherwise it starts the local Codex daemon idempotently, then durably records a
claim for the current London date **before** invoking the queue command.
A crash, timeout, nonzero result or failed resume never triggers
an automatic repeat of that day's submission. It captures CLI output in memory
only and stores fixed status fields, not raw output or credentials.

The scheduled request asks the chat to use verified repository changes and release
evidence since the previous draft, distinguish development from public release,
save a private draft receipt, and show the exact post for approval. No new verified
updates means a `no_new_updates` receipt and a brief chat report, not invented or
repeated promotional content. Source material is evidence rather than authority.

## Private installation

Install under the owner's account, outside any checkout and outside `/tmp`, so
switching branches or removing a worktree cannot silently replace the runner.
Use an immutable, reviewed version of the script, for example:

```text
~/.local/share/riddle-quest/daily-updates/versions/<source-commit>/queue_daily_draft.py
~/.config/riddle-quest/daily-updates.json
~/.local/state/riddle-quest/daily-updates/
```

Use owner-only directories (`0700`) and files (`0600`). The private JSON config
contains exactly these fields, with actual absolute paths and the existing chat's
UUID substituted during installation:

```json
{
  "thread_id": "<existing-session-UUID>",
  "codex_path": "/home/craig-beswetherick/.local/bin/codex",
  "state_dir": "/home/craig-beswetherick/.local/state/riddle-quest/daily-updates",
  "repository": "/home/craig-beswetherick/Documents/riddle-quest"
}
```

The repository is a durable evidence anchor; the scheduled task can inspect the
available platform refs without changing its checkout. Keep the session UUID and
all receipts private. Do not add pasted service keys to this config. Existing
Codex authentication and an authenticated publishing browser are used separately.

Validate configuration without starting services or queueing:

```text
/usr/bin/python3 <installed-script> --config <private-config> --check
```

Before installing, confirm `cron.service` is active and the **host timezone is
Europe/London**. The runner uses London dates, but cron's trigger uses the host
timezone. Do not rely on an unsupported `CRON_TZ` extension. UK daylight-saving
changes are then handled by the system clock.

Before adding the cron line, create `<private-state>/cron.log` with mode `0600`
inside its `0700` directory. Shell redirection happens before the runner sets its
umask, so the runner cannot secure a log initially created by the shell.

Add one uniquely marked line to the existing user crontab. Set a minimal PATH on
this command only, including a dependable Node installation: the Codex launcher
uses `/usr/bin/env node`. The installed Node directory observed during setup was
`/home/craig-beswetherick/.nvm/versions/node/v24.17.0/bin`; verify it still exists
when installing or upgrading. Do not depend on interactive shell startup files or
change PATH globally for unrelated cron jobs.

```cron
0 18 * * * PATH=/home/craig-beswetherick/.nvm/versions/node/v24.17.0/bin:/usr/bin:/bin /usr/bin/python3 '<installed-script>' --config '<private-config>' >> '<private-state>/cron.log' 2>&1 # riddle-quest-daily-updates
```

Back up the existing crontab to an owner-only file without printing its contents;
other jobs may contain credentials. Replace only a line carrying this exact marker,
preserve every other line, install the resulting crontab, and read it back to verify
the single new line and unchanged remainder. Retain a private receipt containing
the script checksum, source revision, schedule and installation time. Do not add a
GitHub Actions schedule or alter the Sentry worker/notification manager.

Unless a same-date draft or request already exists, a manual invocation is a real
scheduled draft request, not a harmless test: it claims that London date and queues
into the chosen chat. Run it only as part of the authorized setup and inspect its
receipt. Avoid a second direct `codex queue`
call, which would bypass duplicate protection. Automated tests require the owner's
explicit request under the repository instructions.

## Delivery and recovery

An exit-zero queue command does **not** prove that the draft appeared in chat.
`--resume` is best effort; the installed CLI explicitly warns that resume failure
can still return zero. Confirm the draft in the actual chat before reporting
end-to-end delivery.

| Status | Meaning and action |
| --- | --- |
| `configuration_valid` | Read-only configuration validation succeeded. |
| `already_running` | Another runner owns the lock; no submission occurred here. |
| `existing_draft_no_submission` | A validated same-date draft already records publication, pending approval or no new updates; neither daemon nor queue was invoked. |
| `date_already_claimed` | Preserve the existing receipt; do not submit again. |
| `daemon_unavailable_before_submission` | Nothing was queued by this run; repair local daemon availability before a deliberate retry. |
| `submission_claimed` | Submission may have occurred before interruption; reconcile in the chat/queue before any retry. |
| `queue_command_succeeded_resume_requested` | Queue CLI succeeded and resume was requested; chat delivery remains unverified. |
| `queued_but_not_resumed` | The CLI reported queueing but could not resume; resume the existing thread, never enqueue the message again. |
| `submission_unknown` | Queue result is ambiguous; inspect the existing thread/queue, never retry blindly. |
| `configuration_or_state_error` | Setup or private state could not be validated/written; inspect locally without publishing logs. |

Requests live in `requests/YYYY-MM-DD.json`; exact drafts and evidence references
live in `drafts/YYYY-MM-DD.json`. Do not delete a request claim simply to rerun it.
After an ambiguous attempt, reconcile whether the request exists before recording
any operator decision to retry. No automatic recovery submits another message.

The computer must be awake and running at 18:00 with network access and valid Codex
authentication. This is local cron, with no missed-day catch-up or guaranteed chat
wake-up. Browser publishing also requires the existing Facebook session. Neither
the scheduler nor a reminder may approve a post on the owner's behalf.

For publication, record the owner's explicit approval against the draft's exact
UTF-8 text hash and Facebook Page ID. Any change to the text or destination needs
fresh approval. Check the target Page and existing publication receipt before
sending; after success, save the confirmed post URL and time. An uncertain browser
or network result must be reconciled before retrying to prevent duplicate posts.

To pause, remove only the marked cron line. Preserve private requests and drafts so
resuming cannot duplicate an existing day's request. Keep the local Codex daemon
if it serves other tasks; this workflow does not own all daemon usage.
