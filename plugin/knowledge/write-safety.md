# How Heidi keeps writes safe

Three layers sit between a request and a change in your account. They exist because the GoHighLevel
API often answers 200 or 201 for a write that did not land.

## 1. Plan first, then apply

Every write tool takes `dry_run`, which defaults to `true`. A dry run returns a plan: each step, the
method and path, and any warnings. Nothing is sent. Re-run with `dry_run: false` to apply.

## 2. A prompt before every apply

A plugin hook intercepts any Heidi tool call with `dry_run: false` and raises a native permission
prompt naming the tool and the sub-account. In-page actions that delete or overwrite need
`confirmed: true` and then a native prompt as well. If you run Claude with permission prompts
bypassed, these prompts may not appear, so keep that mode off while Heidi writes.

## 3. Read back by id

After a write, Heidi reads the object back by its id and reports `verified` for each step. A 2xx
alone is never reported as success. Where a list lags, Heidi polls the read-back until it matches
and never repeats a create because a list looked empty. See
[subaccounts-and-users.md](subaccounts-and-users.md) for the lag behaviour.

## Local receipt log

Every applied write is appended to a local file under `~/.heidi/receipts/` (one `.jsonl` file per
day, readable only by you). It stores the receipt and the sub-account id: never the request
arguments and never a token. Set `HEIDI_RECEIPTS=off` to disable it, or `HEIDI_RECEIPTS_DIR` to move
it. A failure to write the log never fails the write itself.

## Credentials

Tokens live in a local credentials file that only the Heidi server reads. A plugin hook blocks any
tool call that touches that file, and tool output never includes a token value.
