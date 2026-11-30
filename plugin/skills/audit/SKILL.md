---
name: audit
description: Audit a GoHighLevel sub-account read-only and produce a Keep / Fix / Rebuild / Retire matrix plus a prioritized improvement list, covering the API inventory and, with consent, workflow graphs, forms, funnels and Conversation AI bots read from the customer's own tab. Use when the customer asks to audit, review, inventory or clean up a sub-account, or before any rebuild.
---

# Audit

**Status: v1. API inventory plus in-page reads (workflow graphs, forms, funnels, bots). Read-only.**

## Procedure
1. Confirm the sub-account (`heidi_list_locations` if ambiguous).
2. Run `heidi_audit_location` with a clear label. It writes nothing.
3. If sections are unavailable, map each to the missing scope (`${CLAUDE_PLUGIN_ROOT}/knowledge/onboarding-pit-scopes.md`).
4. **In-page pass** (offer it; needs the disclosure in `${CLAUDE_PLUGIN_ROOT}/knowledge/inpage-surfaces.md`
   accepted). Workflow steps, forms content, funnel pages and bots are not in the public API.
   1. Claude in Chrome on a list page of the sub-account (top frame, not a builder).
   2. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/heidi-core.js` (expect `heidi core ready`),
      then `${CLAUDE_PLUGIN_ROOT}/assets/inpage-audit.js` (expect `heidiAudit ready`).
      "No session": customer reloads the tab, load again.
   3. `await heidiAudit.all(locationId)` (or one surface at a time for big accounts:
      `workflows(locationId, { max: 60 })`, `forms`, `funnels`, `bots`). Everything is GET only.
   4. If `workflows.truncated`, say how many were read and offer another pass with a higher `max`.
   5. To fill the matrix's Trigger / Filters / Actions / Notifies columns for a workflow, run
      `await heidiReadWorkflow({ locationId, workflowId })` (load `inpage-workflow-save.js` first) and pass
      its `readback` string to `heidi_workflow_summarize_readback`. Names in `unknown_node_types` are
      finished by eye in the builder.
   Without consent, leave those columns for the owner. Never guess them.
5. Present, in this order:
   1. **Summary**: counts per surface, and anything unavailable.
   2. **Prioritized improvement list**: `prioritized` from the in-page pass merged with the API audit's
      problems, high first. Each line: what, where, why it matters, the fix, and whether Heidi can do
      the fix (and with which skill) or it is the owner's click.
   3. **The matrix** (Keep / Fix / Rebuild / Retire). Verdicts stay blank: the owner decides.
6. Flag the classic problems: duplicate notifications (fire-order map), fields that need a type
   change (`dataType` is immutable), calendars with no team members, pipelines with no open deals,
   published workflows with no trigger, blank assignees after a snapshot load, forms that cannot create
   a contact, blank funnel pages, live bots with no prompt or knowledge base.

## What the in-page findings mean
| Finding | Severity | Usual fix |
|---|---|---|
| Published workflow with no trigger | high | Add the trigger or unpublish |
| Step links to missing steps | high | Rebuild those steps (build-workflow skill) |
| Blank user in a step | high if published | Pick a user; common after a snapshot load |
| Messages with no waits | medium | Add waits |
| Form without email/phone or submit button | high | forms skill |
| Blank funnel page | medium | funnels skill, or remove the step |
| Live bot with empty prompt / no knowledge base | high / medium | conversation-ai skill |
| Built but still Draft; bot configured but off | low | Owner decides to switch on |

## Output
The summary, the prioritized list and the matrix as one markdown file the customer can share.

## Failure table
| Symptom | Cause | Action |
|---|---|---|
| A surface returns `unavailable` or `error` | Internal endpoint changed or no access | Report it; the rest of the audit stands |
| Workflow item with `error` | Workflow unreadable (deleted mid-read, access) | List it as unread |
| Rate-limit retries slow the pass | Large account | Run surfaces one at a time |
| "This tab is a builder" | Builder open | Navigate to a list page, load again |
