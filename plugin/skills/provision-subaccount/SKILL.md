---
name: provision-subaccount
description: Create a new GoHighLevel sub-account (optionally from a snapshot) and seed its custom fields, custom values, pipeline and users, all dry-run first. Use when the customer wants a new client account set up.
---

# Provision a sub-account

**Status: v1 procedure over existing tools.**

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/subaccounts-and-users.md`, `${CLAUDE_PLUGIN_ROOT}/knowledge/snapshots.md`.

## Procedure
1. Collect business name, email, phone, address, timezone, and the snapshot to load (if any). To pick one, call `heidi_list_snapshots` (agency token,
   `snapshots.readonly`) and use the id it returns.
2. `heidi_create_subaccount` with dry_run (default). Show the plan and warnings. Ask to proceed.
3. Apply with `dry_run: false`. Keep the receipt's id.
4. Tell the customer the snapshot loads asynchronously and new sub-accounts lag ~30 minutes on
   list/search. Seed by id; never re-run a step because a list is empty.
5. Ask the customer to create a sub-account token in the new account and add it with
   `heidi-mcp setup` (onboarding skill, step 2-3). Custom values and users need it.
6. Seed, each as dry-run then apply: `heidi_custom_fields_upsert`, `heidi_tags_upsert`,
   `heidi_custom_values_set`, `heidi_pipeline_upsert`, `heidi_user_create`. Tags are created by
   name and never renamed or deleted.
7. To correct the business profile (name, contact, address, timezone), read it first with
   `heidi_get_location`, then use `heidi_business_profile_update` (agency token; sends only
   changed fields). Profile and tag lists can lag a write, so trust the receipt's by-id read-back,
   not an immediate list.
8. If a snapshot was loaded, walk the installer steps in `${CLAUDE_PLUGIN_ROOT}/knowledge/snapshots.md` (users, calendars,
   repointing user references, custom values, booking links).

9. To check the result against what the snapshot should provide, call `heidi_checklist_run` with the expected
   tag, custom field, custom value, pipeline, calendar and workflow names. It is read-only and reports
   present (with id) or missing per item. Lists lag on a new sub-account, so re-run it later instead of
   creating anything because an item shows missing.

10. If the customer needs multiple opportunities for one contact in a pipeline, or plans to send
    client-facing email, walk them through the relevant browser procedure in
    `${CLAUDE_PLUGIN_ROOT}/knowledge/account-settings-browser-procedures.md`. Verify the setting in
    the sub-account before treating it as complete.

## Done when
Every receipt step is `verified: true`, or each unverified step is explained to the customer.
