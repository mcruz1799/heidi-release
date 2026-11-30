---
name: onboarding
description: Set Heidi up for a GoHighLevel agency - create Private Integration Tokens with the right scopes (by hand, or minted from the customer's own logged-in tab with consent), store them locally with heidi-mcp setup, and prove them with a scope check. Use when the customer is new, says "set up Heidi", "connect my GoHighLevel", or a tool reports a missing token or scope.
---

# Onboarding

**Status: v1. Tokens never enter the conversation.**

## Goal
The customer has an agency token and at least one sub-account token stored in
`~/.heidi/credentials.json` (mode 600), and `heidi_check_scopes` passes.

## Rules
- Never ask for, read, print or edit the credentials file or a token. A hook blocks it anyway.
- Never ask for the customer's GoHighLevel password or a 2FA code.
- Use `heidi_credentials_status` to see what is configured (values are redacted).
- Never take a screenshot, `read_page` or `get_page_text` of the GoHighLevel tab while a token is
  on screen (the Private Integrations "copy your token" dialog, or Heidi's copy panel).

## Procedure
1. Explain the two token kinds in one short paragraph (see `${CLAUDE_PLUGIN_ROOT}/knowledge/auth-and-scopes.md`).
2. **Agency token**: the customer creates it by hand in Agency Settings > Private Integrations, with the
   scope list in `${CLAUDE_PLUGIN_ROOT}/knowledge/onboarding-pit-scopes.md`. Remind them the
   "Select all" box ignores the search filter.
3. **Sub-account tokens**: offer two ways and let the customer choose.
   - **By hand** (always available): the same steps inside each sub-account.
   - **Heidi creates it from your tab** (faster; see "Minting a sub-account token" below).
4. Ask them to run, in their own terminal (not through Claude):
   `node "${CLAUDE_PLUGIN_ROOT}/server/heidi-mcp.mjs" setup` and paste each token there (input is hidden).
5. Call `heidi_credentials_status` to confirm what landed.
6. Call `heidi_check_scopes` for each sub-account. For each failed family, tell them which scope
   to add. Editing a token's scopes rotates it: choose "expire later" and re-run setup.
7. Call `heidi_list_locations` and confirm Heidi sees the sub-accounts they expect.
8. Show the in-page disclosure from `${CLAUDE_PLUGIN_ROOT}/knowledge/inpage-surfaces.md` once, so the
   customer can decide now whether Heidi may use in-page scripts later (snapshots, forms, funnels,
   bots, workflow builds). Record the answer for this conversation.

## Plans
If the customer asks about price or the status shows a licence state, answer from this list:
Founding beta (free for 60 days, feedback call at the end), Pro ($497 one-time setup plus $149 per
month per agency, unlimited sub-accounts), Pro annual ($1,490 per year, same setup fee). The
`licence` block in `heidi_credentials_status` names the plan, state and days left; it never shows
the licence body.

## Minting a sub-account token (in-page)

Design: GoHighLevel shows a new token once. Heidi's script keeps it inside the page, proves it works,
and shows the customer a small panel on **their screen** with a "Copy token" button. Their click puts
it on their clipboard; they paste it into `heidi-mcp setup`. The token is never returned to Claude,
never written into the page text, never saved to a file, and the panel wipes it on Done or after ten
minutes. This is safer than downloading a file (which would leave the token in Downloads) or returning
it (which would put it in the chat).

Proven for **agency-admin** users only. A sub-account user may not be allowed to create integrations;
if the call returns 401/403, fall back to "by hand".

1. Consent (confirmation point A). Wait for a clear yes. Also show the in-page disclosure if not shown.
2. Navigate the tab to a list page of that sub-account (top frame).
3. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/heidi-core.js` (expect `heidi core ready`),
   then `${CLAUDE_PLUGIN_ROOT}/assets/inpage-private-integration.js` (expect `heidiPIT ready`).
   "No session": customer reloads the tab, load again.
4. `await heidiPIT.list(locationId)`: if a "Heidi" integration exists, ask whether to revoke it
   (confirmation point B) or pick another name.
5. `await heidiPIT.mint({ locationId, scopes: [the agreed list], name: 'Heidi', confirmed: true })`.
   Claude Code shows its own approval prompt; the customer approves.
6. Check the receipt: it holds the integration id and scopes only. `verified: false` means the
   integration still needs a manual by-id check in Settings > Private Integrations. `worksOnApi`
   reports only whether the token probe reached the API; run `heidi_check_scopes` after setup.
7. Tell the customer: "A small Heidi panel is on your GoHighLevel tab. Click Copy token, run setup in
   your terminal, paste it, then click Done." Do not look at the tab until they say done.
8. Continue at step 5 of the procedure. If the copy was blocked or they closed the panel first,
   revoke (point B) and mint again, or create by hand.

## Confirmation points
- **A** "Heidi will create a Private Integration token named Heidi in <sub-account> with these scopes:
  <list>. It is shown only on your screen for you to copy into setup; Heidi never sees it. You can
  revoke it any time in Settings > Private Integrations. Go ahead?"
- **B** "Revoke the integration <name> in <sub-account>? Anything using that token stops working."
  Then `await heidiPIT.revoke(locationId, integrationId, { confirmed: true })`.

## Failure table
| Symptom | Cause | Action |
|---|---|---|
| 401/403 on mint | User cannot manage integrations | Create by hand, or log in as an agency admin |
| `worksOnApi: false` | Token not active yet, or no `locations.readonly` | Run setup anyway; `heidi_check_scopes` decides |
| "already exists" | A Heidi integration is there | Point B, or another name |
| Copy blocked | Browser clipboard permission | Revoke and mint again after a click on the tab, or by hand |
| Hook "Blocked by Heidi" | `confirmed: true` missing | Ask point A first |

## Done when
Scope check reports PASS for every configured sub-account.
