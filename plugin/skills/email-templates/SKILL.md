---
name: email-templates
description: Create and change plain-text GoHighLevel email templates from the customer's own logged-in tab (the public API cannot write them with a location token). Use when the customer asks to add, write or update an email template for a workflow or campaign.
---

# Email templates

**Status: v1 (in-page). Plain-text templates only. Code and drag-and-drop templates are never written.**

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/inpage-surfaces.md`.

## Preconditions
- The customer accepted the in-page disclosure in this conversation. Without a yes, guide the clicks in
  Marketing > Emails > Templates > New > Blank template > Plain text editor instead.
- Claude in Chrome is on the customer's logged-in tab, on a **list page** of the target sub-account
  (not the template editor: an open editor saves over Heidi).

## Loading
1. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/heidi-core.js` (expect `heidi core ready`).
2. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/inpage-email.js` (expect `heidiEmail ready`).
3. Reload or navigation wipes both: load again.

## Procedure: new template
1. Agree the name and the body in chat. The body is the `html` string; keep it simple markup.
2. `await heidiEmail.list(locationId)`; check `complete` and that the name is free (create refuses a duplicate).
3. `await heidiEmail.create({ locationId, name, html, previewText })`.
4. Verify: `verified: true`. If the receipt warns that the content save failed, the template exists empty:
   do not call create again; update it by id instead.

## Procedure: change a template
1. Show the customer the new content and get an explicit yes (confirmation point A).
2. `await heidiEmail.update({ locationId, templateId, html, previewText, confirmed: true })`.
   It refuses a template that is not plain text. `verified: true` means the version moved.

## Not available
Deleting a template, and reading a saved body back (the page can read only the list row). Tell the customer
to open the template to eyeball the text.
