# What the GoHighLevel API can and cannot do

Heidi uses the official API first. When a surface has no API, Heidi says so and works in your
own logged-in browser tab instead (with your permission), or hands you the clicks.

## API-able (Heidi does these with tools)

| Area | Read | Write | Notes |
|---|---|---|---|
| Sub-accounts (locations) | yes | create, update profile | Create and profile edits need the **agency** token (`locations.write`) |
| Snapshots | list | load into a new sub-account at create time | Creating or editing a snapshot is UI-only |
| Contacts | yes | yes | Upsert matches on email/phone only, never on a custom field |
| Opportunities | yes | yes | One open opportunity per contact per pipeline unless the sub-account toggle allows more |
| Pipelines | yes | yes | Needs the `pipelines.*` scopes, not just `opportunities.*` |
| Custom fields | yes | yes | `dataType` is immutable once created |
| Custom values | yes | yes | Needs the sub-account's own token |
| Tags | yes | yes | |
| Calendars | yes | yes | Several shape traps, see [calendars.md](calendars.md) |
| Users | yes | create, update | Needs the sub-account's own token; phone edits are OTP-gated |
| Email templates | yes | yes | List key is `builders` |
| Voice AI agents | yes | yes | Agents and their actions are fully API-manageable |
| Social Planner posts | yes | yes | Only sees channels connected inside Social Planner itself |
| Custom objects | yes | yes | Separate API surface and scopes; a schema can never be deleted |
| Workflows | **list only** | **no public write API** | id, name, status and version only |

## UI-only (no public API)

- **Workflow triggers and actions.** The list endpoint returns metadata only; there is no
  detail endpoint and no create/update endpoint.
- **Forms and surveys.** Read-only. `forms.write` only authorizes a file upload, and a create
  attempt returns a 401 that looks like a scope problem but means "no such write surface".
- **Funnels, websites, dashboards, SMS templates, Documents & Contracts authoring.**
- **Conversation AI (text bots).** No API at all; even the agency token is refused.
- **Snapshot creation, sharing and pushing.**
- **Sub-account toggles** such as "allow more than one opportunity per contact in the same pipeline".
- **Dedicated sending domains** and other Settings pages.

## How Heidi handles workflows

Fallback chain, always disclosed before Heidi starts:

1. **Official API**: used wherever it exists (today: listing only).
2. **The builder's own save endpoint, through Claude in Chrome on your logged-in tab**: the same
   request the builder makes when it auto-saves. Heidi captures one real save first, then sends
   a hand-built node list, then validates in the builder.
3. **UI clicks** in the builder, on your tab, as a last resort.

Every workflow change is verified by reloading the builder and reading the canvas back. The
builder's "Saved" indicator is not proof.
