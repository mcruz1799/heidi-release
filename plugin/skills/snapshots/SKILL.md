---
name: snapshots
description: Cut, version and push GoHighLevel snapshots from the customer's own logged-in tab, then run the post-load fixes - or explain and repair a snapshot install. Use when the customer asks to make a snapshot, update one, push or load a snapshot into sub-accounts, fix a broken snapshot install, or asks what a snapshot carries.
---

# Snapshots

**Status: v1. Cut / refresh / push run in-page (agency admin). Delete, overwrite and full
re-selection need the customer's explicit OK.**

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/snapshots.md` and
`${CLAUDE_PLUGIN_ROOT}/knowledge/inpage-surfaces.md` (disclosure, loading, traps).

## Preconditions
- The customer accepted the in-page disclosure in this conversation (show it if not). Without a
  yes, walk them through the UI clicks instead.
- Claude in Chrome is connected to the customer's logged-in GoHighLevel tab, and the user is an
  **agency admin** (snapshots are agency-level).
- A sub-account token is configured for each destination you will repair afterwards
  (`heidi_credentials_status`).

## Loading
1. Navigate the tab to a list page of the **source** sub-account (for example Contacts), top frame.
2. `javascript_tool`: the full text of `${CLAUDE_PLUGIN_ROOT}/assets/heidi-core.js`. Expect
   `heidi core ready`. Anything else: follow the reason it gives (reload, wrong page, builder open).
3. `javascript_tool`: the full text of `${CLAUDE_PLUGIN_ROOT}/assets/inpage-snapshots.js`. Expect
   `heidiSnapshot ready`.
4. After any navigation or reload, load both again.
5. If calls fail with "no session", ask the customer to reload the tab, load again; if it still
   fails, have them log out and in. Never ask for a password or code.

## Cut a snapshot
`heidiSnapshot.list()` returns `{ snapshots, complete, warnings }`. If `complete` is false,
the first 100 rows cannot prove that a named snapshot is absent; check the UI before creating
another with that name.

1. Confirm the source is a **build sub-account with saved Draft workflows**, no builder open. Do not
   cut from a live client account unless the customer insists after you explain why.
2. `await heidiSnapshot.categories(sourceId)`, then `await heidiSnapshot.assets(sourceId, cat)` for
   each category the customer wants. Show a short pick list (names, counts) and agree the selection.
3. `await heidiSnapshot.create({ name, sourceLocationId, select: { workflow: [...], tags: [...] } })`.
4. **Verify the receipt**: `verified: true` and `contents` lists what was picked. `ok: false` with
   "EMPTY" means the snapshot captured nothing: do not push it; re-check the selection and recut, or
   offer to delete it (delete needs the OK below).

## Refresh (new version)
- Adding assets: `refresh({ snapshotId, sourceLocationId, select: {...} })` keeps everything already
  in it (`keepExisting: true` default). Refresh cuts the version immediately: show the selection first.
- Replacing the whole selection (`keepExisting: false`) drops anything not listed. Confirmation point
  A below, then pass `confirmed: true`.
- Verify: a new entry in `versions` and `verified: true`.

## Push into sub-accounts
1. Get the destination list: `await heidiSnapshot.locations(snapshotId, query)`. Use its `locations`
   array to agree the exact sub-accounts by name. If `complete` is false, narrow the query or check
   the destination independently before treating an absent name as missing.
2. Take `select` from `await heidiSnapshot.contents(snapshotId)` (snapshot asset ids by category).
3. `await heidiSnapshot.conflicts({ snapshotId, locationIds, select })`. Tell the customer, per
   sub-account, what already exists there.
4. **Default: skip every conflict** (`overwrite: []`): existing objects stay untouched, no duplicates.
   Offer overwrite only per category and only if the customer chooses it, explaining that an
   overwritten workflow reverts their local edits (keeps its id, stays Draft), email steps may need
   their template re-selected, and tags never rename.
5. Confirmation point B, then `await heidiSnapshot.push({ snapshotId, locationIds, select, overwrite, confirmed: true })`.
   Claude Code shows its own approval prompt; the customer approves there too.
6. Verify: `verified: true`, `batch.status: 'completed'`, `failed` empty. Show `plan` (what was skipped
   or overwritten per sub-account).

## Post-load fixes (every destination, every push)
Run with the MCP tools where they exist; otherwise guide the customer in the UI.
1. **Users never carry.** Add the team to the sub-account (`heidi_user_create`).
2. **Calendars arrive off with no team members.** Add team members, then switch each on
   (`heidi_calendar_upsert`). GoHighLevel refuses to activate a calendar with no team members.
3. **Assignees and "from" users go blank** in workflow steps (tasks, notifications, assign user).
   Repoint every one: `inpage-audit.js` `workflows()` lists them as `blankUsers`; fix in the builder
   or with the build-workflow skill.
4. **Custom values arrive empty.** Fill them (`heidi_custom_values_set`); rebuild booking-link values
   because calendar slugs gained a suffix.
5. **Workflows arrive as Draft.** Publishing is a separate, customer-approved step per sub-account.

## Delete
Confirmation point C, then `await heidiSnapshot.remove(snapshotId, { confirmed: true })`. Verify
`verified: true` (gone from `list()`). There is no undo. Never delete a snapshot Heidi did not create
in this conversation unless the customer names it.

## Confirmation points (exact wording, wait for a clear yes)
- **A** "This replaces the whole selection of <snapshot> with: <list>. Anything not listed leaves the
  snapshot from this version on. Go ahead?"
- **B** "Push <snapshot> into <N> sub-accounts: <names>. Existing objects will be <skipped | overwritten
  for: categories>. Go ahead?"
- **C** "Delete snapshot <name>? It cannot be undone, and sub-accounts loaded from it keep their copies."
Only after a yes, add `confirmed: true`. The guard hook blocks the call without it.

## Failure table
| Symptom | Cause | Action |
|---|---|---|
| `heidi core loaded, but this page is not usable` | Wrong host, builder or iframe | Open a list page of the sub-account, top frame; load again |
| `companyId` could not be told | Agency page without claims | Open any sub-account page, load again |
| 401/403 on snapshot calls after retries | User is not an agency admin, or session expired | Ask for an agency-admin login; reload the tab |
| Receipt `ok: false`, "EMPTY" | Selection excluded or wrong ids | Do not push; recut with ids from `assets()` |
| `short` in warnings | Some assets not captured | Show which; recut or refresh with the missing ids |
| "already running" | Another push of this snapshot | Wait, then check `batch` again |
| Push `failed` not empty | Destination error | Report names; retry only those after the customer agrees |
| Push still processing after 3 min | Large push | Check the push history in the UI; do not re-push |
| Hook "Blocked by Heidi" | `confirmed: true` missing | Ask the confirmation question first |
