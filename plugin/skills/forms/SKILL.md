---
name: forms
description: Create and change GoHighLevel forms and surveys from the customer's own logged-in tab - standard contact fields, submit button, submit action (message or redirect), survey slides - and read them back. Use when the customer asks to build, add, edit or fix a form, survey, opt-in or lead form.
---

# Forms and surveys

**Status: v1 (in-page). Standard contact fields plus text, dropdown, multi dropdown, date, checkbox, phone and money custom fields; file upload is not proven yet.**

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/inpage-surfaces.md`. The public API is read-only for forms.

## Preconditions
- The customer accepted the in-page disclosure in this conversation. Without a yes, guide the
  clicks in Sites > Forms instead.
- Claude in Chrome is on the customer's logged-in tab, on a **list page** of the target sub-account
  (not the form or survey builder).

## Loading
1. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/heidi-core.js` (expect `heidi core ready`).
2. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/inpage-forms.js` (expect `heidiForm ready`).
3. Reload or navigation wipes both: load again. "No session": customer reloads the tab, load again.

## Procedure: new form
1. Agree the spec in chat: name, fields in order (from `heidiForm.field`: firstName, lastName,
   fullName, email, phone, companyName; each takes overrides such as `{ required: true, label }`),
   button text, and what happens on submit (a thank-you message, or an https redirect URL).
2. Every form needs email or phone, or submissions cannot create a contact. The script enforces it.
3. `await heidiForm.list(locationId)` to check for a duplicate name. Check `complete.forms` before
   treating a missing form as absent; a 100-row page may omit more forms. `complete.surveys` reports
   the same limit for surveys.
4. `await heidiForm.create({ locationId, name, fields: [heidiForm.field.firstName({ required: true }), heidiForm.field.email()], submitLabel, onSubmit: { message } })`.
   The script builds the full layout object (a bare form saves but renders blank) and a complete
   submit button.
5. Verify: `verified: true`, and the returned `fields` match the spec. Ask the customer to open the
   form in Sites > Forms to see it (and to close the builder before any further edit by Heidi).

## Procedure: change a form
1. `await heidiForm.get(formId)`; show the current fields.
2. Confirmation point A, then `await heidiForm.update({ locationId, formId, fields, submitLabel, onSubmit, confirmed: true })`.
   Passing `fields` replaces the whole field list (the button is re-added).
3. Verify: `verified: true`; `before` vs the new `fields` is the change you described.

## Procedure: survey
1. Agree slides: each `{ name, fields: [...] }`, at least one field per slide, email or phone somewhere.
2. `await heidiForm.createSurvey({ locationId, name, slides })`.
   To branch, create a RADIO custom field first (`heidi_custom_fields_upsert`, with options), place
   `heidiForm.field.custom(cf)` on a slide, and pass
   `jumps: [{ field: <field key without "contact.">, equals: <one of its options>, toSlide: <slide name or 1-based number> }]`.
   The target must be a different slide than the one holding the radio.
3. Verify: `verified: true`, slide names, field tags and jump rules match. The survey builder can take ~25 s to
   paint; that is normal.

## Confirmation points
- **A** "This changes form <name>: <old fields> becomes <new fields> (button: <text>, on submit:
  <action>). Embedded copies on live pages update too. Go ahead?"

## Never
- Never edit a form that is open in the builder (its Save overwrites Heidi's change).
- Never re-create a form because a read came back empty right after a save: reads lag a few seconds.
- Never add custom fields by guessing their keys or ids. Create or look the field up with
  `heidi_custom_fields_upsert` first and pass the returned object to `heidiForm.field.custom(...)`.
  Proven types: `TEXT`, `SINGLE_OPTIONS` (dropdown), `DATE`, `CHECKBOX`; dropdown and checkbox need their options on
  the object. For any other type tell the customer it is not supported yet.

## Failure table
| Symptom | Cause | Action |
|---|---|---|
| "a form without email or phone" | Spec has no contact field | Ask which to add |
| Receipt warning "read-back is still stale" | Lag over 12 s | `get(formId)` again in a minute; do not re-create |
| Builder shows an empty canvas | Record saved without the layout object (not by Heidi) | `update` with the fields: it rebuilds the layout |
| 404 on save after retries | Form deleted, or wrong sub-account | `list()` and check the tab's sub-account |
| "This tab is a builder" | Builder open | Navigate to a list page, load again |
| Hook "Blocked by Heidi" | `confirmed: true` missing on update | Ask confirmation point A first |
