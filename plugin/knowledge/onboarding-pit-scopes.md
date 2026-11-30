# Scopes to tick when creating tokens for Heidi

Create the tokens in **Settings > Private Integrations > Create new integration**. Name them
so you recognise them later (for example "Heidi"). Copy the token once; GoHighLevel will not
show it again. Then run `heidi-mcp setup` in your own terminal and paste it there.

## Agency token (one per agency)

| Scope | Why |
|---|---|
| `locations.readonly` | List and read sub-accounts |
| `locations.write` | Create sub-accounts, edit business profiles |
| `snapshots.readonly` | List snapshots to load into new sub-accounts |
| `companies.readonly` | Resolve your agency id |

All four scopes were checked against the live Private Integrations picker (October 2026) and exist.

## Sub-account token (one per sub-account Heidi works in)

Read scopes (needed for audits):

| Scope | Why |
|---|---|
| `locations.readonly` | Business profile, timezone |
| `contacts.readonly` | Contact counts and lookups |
| `opportunities.readonly` | Opportunities and the pipeline list |
| `locations/customFields.readonly` | Field inventory |
| `locations/customValues.readonly` | Custom value inventory |
| `locations/tags.readonly` | Tag inventory |
| `calendars.readonly` | Calendars and free slots |
| `workflows.readonly` | Workflow list |
| `users.readonly` | Team members (calendars need a real user) |
| `forms.readonly` | Form list (optional) |
| `emails/builder.readonly` | Email template list (optional) |
| `links.readonly` | Trigger links (optional) |
| `conversations.readonly` | Conversation search (optional) |

Write scopes (needed for builds):

| Scope | Why |
|---|---|
| `contacts.write` | Test contacts, tags on contacts |
| `opportunities.write` | Opportunities |
| `pipelines.readonly`, `pipelines.create`, `pipelines.write` | Create and update pipelines |
| `locations/customFields.write` | Create custom fields |
| `locations/customValues.write` | Set custom values |
| `locations/tags.write` | Create tags |
| `calendars.write` | Create and update calendars |
| `users.write` | Create users |

Every scope above was checked against the live picker (October 2026) and exists. A few are labelled
oddly in the picker, for example the pipeline scopes read `pipelinesreadonly - pipelines.readonly`
instead of "View ...". Match on the scope name after the dash. The picker ticks nothing for you and
has a "Select all" box: do not use it, tick only the scopes listed here.

## Check your work

Ask Heidi to "check my scopes" (tool `heidi_check_scopes`). It makes one read per scope family
and reports PASS or the exact families that are missing. Write scopes are proven the first time
Heidi writes, and every write is read back by id.
