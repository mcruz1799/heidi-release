# Snapshots

A snapshot copies a sub-account's build (workflows, fields, custom value keys, tags, pipelines,
calendars, forms, templates) into other sub-accounts.

## Carried vs not carried

| Carried | Not carried |
|---|---|
| Workflows (as configured), with internal "trigger is" and remove-from-workflow links remapped | **Users**, and therefore every user reference inside workflow steps |
| Custom fields, custom value **keys**, tags | Custom value **values** (they arrive empty) |
| Pipelines, forms, email templates (with editor type) | Calendar team members (calendars arrive **inactive**) |
| Calendars (structure) | Secrets, tokens, inbound webhook URLs, chat widget ids (regenerated per sub-account) |
| Template links and the per-step sync flag | Original calendar slugs (a random suffix is added) |

## What a fresh install breaks, and the installer steps

1. **Users never carry over.** Add the team to the sub-account first.
2. **Calendars arrive inactive with no team members**, and workflows that reference them cannot
   publish ("Referenced calendar does not exist"). Add team members, then switch each calendar on.
   GoHighLevel refuses to activate a calendar with zero team members.
3. **Steps holding a user from the source account** (task assignee, notification recipient,
   "from" user) render blank and fail publish validation. Repoint every one.
4. **Every custom value is empty.** Fill them (Heidi: `heidi_custom_values_set`).
5. **Booking-link custom values break** because calendar slugs gained a suffix. Rebuild them.
6. **Contact owner is only set by a booking**, so tasks assigned to the contact's owner skip brand
   new leads unless something assigns an owner first.

## Reloading a snapshot into a sub-account that already has it

- The load dialog matches existing objects by id. With default options it **skips every existing
  object**: no duplicates, no change, and updated workflows never arrive.
- To update an install, delete the snapshot's workflows (move the customer's own workflows to
  their own folder first), then load. Workflows return as Draft with new ids, wired to the existing
  fields, values, tags, calendars and pipelines.
- **"Overwrite all"** reverts installer edits and gives calendars new slugs, but leaves custom
  values and calendar team members alone.
- **Overwriting a single workflow** keeps its id but its email steps can point at template copies
  from the source account ("Email template does not exist"). Re-select each email step's template.
- **Any load wipes per-location user assignments** in the workflows it overwrites. Run the
  repoint pass after every load, before publishing.

## Cutting and pushing from your tab

Heidi can cut, refresh and push snapshots from an agency admin's logged-in tab
(`inpage-surfaces.md`). Rules it follows:

- **Cut only from a build sub-account whose workflows are saved Drafts**, with no builder open.
  A live client account carries live data and half-finished edits; a builder holds unsaved changes.
- **Read the contents back after every cut or refresh.** A request that lists a selected category
  as excluded produces an empty snapshot without any error.
- **Push skips conflicts by default.** Overwrite a category only on the customer's explicit choice,
  per category. Pushed workflows arrive as Draft; publishing is a separate step.
- **Run the post-load fixes in every destination**: add users, add calendar team members and switch
  calendars on, repoint every blank assignee or "from" user, fill custom values, rebuild booking links.

## Testing a snapshot

A trial or master account cannot run workflows, so a snapshot is only proven by installing it:
share it to a test agency (one-time link), create a throwaway sub-account from it, test with
your own contacts, then delete the test sub-account.

- **Share links cannot be revoked.** One-time links die on first import; permanent links live on.
  Prefer one-time links.
- The snapshot **Refresh** button cuts a new version immediately with no confirmation. Review the
  selection first.
- A fresh test sub-account sends email through a shared domain; sends can be logged delivered and
  never arrive. Prove sends from the stored outbound message, not the inbox.

## Naming convention that survives a live account

`NN - Category | Descriptive name`, numbered in blocks of ten per category (01-09 intake,
10-19 nurture, 20-29 reputation, 30-39 compliance, 40-49 internal), with folders using the same
prefixes. Inserting a new workflow never forces a rename cascade. Every business-specific string
lives in a custom value, never typed into a step.
