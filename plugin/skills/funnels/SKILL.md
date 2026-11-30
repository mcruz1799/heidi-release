---
name: funnels
description: Create GoHighLevel funnels, steps and draft page content (a headline page, or raw builder page data) from the customer's own logged-in tab, and read pages back. Draft only - never publishes. Use when the customer asks to make a funnel, landing page, opt-in page or add a funnel step.
---

# Funnels

**Status: v1 (in-page). Draft only. Only the heading and the link button are proven; publishing and
domains stay customer clicks.**

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/inpage-surfaces.md`. The public API is read-only for funnels.

## Preconditions
- The customer accepted the in-page disclosure in this conversation. Without a yes, guide the clicks.
- Claude in Chrome is on the customer's logged-in tab, on a list page of the target sub-account
  (not the page builder).

## Loading
1. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/heidi-core.js` (expect `heidi core ready`).
2. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/inpage-funnels.js` (expect `heidiFunnel ready`).
3. Reload or navigation wipes both: load again. "No session": customer reloads the tab, load again.

## Procedure
1. Agree: funnel name, steps (name + path slug each), and the headline for each page.
2. `await heidiFunnel.list(locationId)` to check for duplicates. Check `complete` before treating a
   missing funnel as absent; a 100-row page may omit more funnels.
3. `await heidiFunnel.createFunnel({ locationId, name })`. If `verified: false` with a list warning,
   continue: the next step proves it.
4. For each step: `await heidiFunnel.addStep({ locationId, funnelId, name, path })`. Verify
   `verified: true` and keep the `pageId`.
5. For each new page: `await heidiFunnel.saveHeadlinePage({ locationId, funnelId, pageId, headline })`.
   Verify `verified: true` and `headings` shows the headline.
6. Tell the customer the pages are **drafts**. They review in the page builder and press Publish
   themselves. Heidi does not publish and has no publish function.

## Replacing a page that has content
`savePage` / `saveHeadlinePage` refuse a page that was already saved unless `confirmed: true`.
Confirmation point A first. Show what is there with `await heidiFunnel.readPage(pageId)` (`headings`).

## Link button
For a page with a headline and one button that opens a link, use
`await heidiFunnel.saveButtonPage({ locationId, funnelId, pageId, headline, button: { text, url } })` instead of
step 5. `url` must be http(s), mailto: or tel:; add `newTab: true` to open it in a new tab. Verify `verified: true` and `buttons` shows the text, the
`url` action and the URL. Same replace rule and confirmation point A as below.
For a phone or email button pass `button: { text, type: "call", phone: "+15555550100" }`, `type: "sms"` (same `phone`)
or `type: "email", email: "name@example.com"`; `buttons` then shows `click-to-call`, `click-to-sms` or
`click-to-mail` with the number or address. For a go-to-step button pass `type: "step", stepId` (the `stepId` that
`heidiFunnel.addStep` returned for another step in the same funnel); `buttons` shows `go-to-funnel-step` and `stepId`.
Other button actions (popup, scroll to element, download) are not proven.

## Image
For a page with a headline and one image, use
`await heidiFunnel.saveImagePage({ locationId, funnelId, pageId, headline, image: { url, alt } })`. `url` must be
https and already hosted (no file upload); `alt` is optional but worth setting. Verify `verified: true` and `images`
shows the URL and alt. Same replace rule and confirmation point A as below. Uploading a file and link actions on
the image are not proven.

## Form embed
For a page with a headline and one form, use
`await heidiFunnel.saveFormPage({ locationId, funnelId, pageId, headline, form: { formId } })`. The form must
already exist in the same sub-account (create it with the forms skill first); the asset checks that by id and
refuses otherwise. Verify `verified: true` and `forms` shows the id. Same replace rule and confirmation point A as
below. Form styling and the after-submit action are left at the builder defaults.

## Other elements
Other elements are not proven. Do not hand-write their page data. Tell the
customer to add them in the builder, or capture one real builder save of that element first
(backlog), then pass raw `pageData` to `savePage`.

## Confirmation points
- **A** "Page <name> already has content (<headings>). Replacing it puts in: <new content>. The old
  draft is not kept by Heidi. Go ahead?"
- Publishing: never. If asked, explain it stays their click and point them to the Publish button.

## Failure table
| Symptom | Cause | Action |
|---|---|---|
| "step created but its page has not appeared" | Lag | `pages(locationId, funnelId)` again in a few seconds |
| "that page does not belong to that funnel" | Wrong ids | `pages()` and pick again |
| Warning "points at an older save" | Lag over 10 s | `readPage()` before trusting it; do not re-save |
| Builder shows the old page | Builder was open during the save | Close it, reload, check; save again only if missing |
| `list` returns a non-200 status | Internal list endpoint changed | Proceed; verify via `addStep` and `pages` |
| Hook "Blocked by Heidi" | Publish pattern or missing `confirmed` | Publishing is the customer's click; ask point A for replacements |
