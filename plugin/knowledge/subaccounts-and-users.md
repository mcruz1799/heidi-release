# Sub-accounts and users

## Creating a sub-account

- `POST /locations/` with the **agency** token. Include `snapshotId` to load a snapshot.
- **The snapshot load is asynchronous.** Workflows, custom value keys and other assets appear
  one to three minutes after the create returns.
- **New sub-accounts have a read lag.** For roughly 30 minutes, writes return 201 with a real id
  but list endpoints, search and the UI itself can show nothing. A contact created this way is
  readable immediately by `GET /contacts/{id}`; only the indexes lag. Custom fields do not lag
  the same way.
- **Pipelines lag even on an established sub-account.** Read straight after a create or a stage
  update, a pipeline can be missing or show the old stages for several seconds. Poll the read-back
  until it matches. A create repeated in that window fails with "Pipeline with the same name
  already exists", which means the first one landed.
- **Tags, custom values and the business profile lag on established sub-accounts too.** A tag
  create can be missing from the list for several seconds. A custom value list read can keep
  showing the old value for 20 seconds or more after a write while `GET` by id already shows the
  new one. A business profile `PUT` can read back unchanged on the first read. Verify by id, and
  poll until every changed field shows before calling it done. Do not repeat the write.
- **Never re-run a seed because a list came back empty.** That is how duplicate fields and
  pipelines get created. Verify by id, or re-POST once and look for an "already exists" error.
- GoHighLevel allows duplicate sub-account names. Heidi warns before creating one.

After creating a sub-account, create a sub-account token inside it (see
[onboarding-pit-scopes.md](onboarding-pit-scopes.md)). Custom values and users need it.

## Custom fields vs custom values

- **Custom fields** live on the contact (or opportunity) and hold what you learn *from the lead*.
- **Custom values** are account-level settings: business name, phone, review link, colours.
  Rule of thumb: if the answer is the same for every contact, it is a custom value.
- **A custom field's `dataType` is immutable.** Converting text to a dropdown means delete and
  recreate, which discards every stored value.
- `CHECKBOX` needs a non-empty options list. Options are flat strings on this endpoint.
- Opportunity fields read back empty unless you pass `model=opportunity`.
- `MONETORY` is the enforced spelling.
- **Workflows read custom values from a publish-time snapshot.** A custom value cannot be used
  as a counter or flag that a workflow updates; every run sees the stale value. Contact fields
  are live.

## Users

- Created with `POST /users/` using the **sub-account** token; the body needs `companyId`,
  `locationIds` and a password. The agency token is refused on every `/users/` route.
- Heidi is idempotent on email: an existing user is returned rather than duplicated.
- `lastName` rejects parentheses.
- `DELETE /users/{id}` is asynchronous; recreating a just-deleted email fails for a while.
- **A user's phone cannot be set by API.** The edit triggers an emailed one-time code the user
  must complete.
- **Agency admins are not sub-account users** until given access to that sub-account. Until
  then, task assignee and notification recipient pickers show "No Data", and a builder tab
  opened before the grant keeps showing it. Open a fresh tab after granting.
- **A sub-account with zero users cannot have calendars**, round robin, assign-to-user, owner
  tasks or internal notifications. Check users before planning any of those.

## Opportunities

- By default a contact may hold only one open opportunity per pipeline (400
  `OPPORTUNITY_NO_DUPLICATE`, with the existing id in `meta.existingId`). This is a
  per-sub-account toggle: Settings > Objects > Opportunities > Details, "Allow more than one
  opportunity per contact in the same pipeline". It is not on the Opportunities & Pipelines page.
- Pipelines: `POST` requires `locationId` in the body; `PUT` rejects it. `PUT` replaces the whole
  stage array, so reuse existing stage ids by position to keep opportunities attached.
- `/opportunities/` rejects `notes`; add notes separately.

## Contacts

- Duplicate detection matches on email and phone, including additional phones. There is no
  dedupe or upsert on a custom field, and CSV import matches only Contact ID, email, phone.
- Imports are CSV only.
- When storing a second phone, send `phone` and `additionalPhones` together; sending
  `additionalPhones` alone promotes that number and drops the old primary.
