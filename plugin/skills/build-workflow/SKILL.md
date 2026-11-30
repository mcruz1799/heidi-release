---
name: build-workflow
description: Plan and build a GoHighLevel workflow as a Draft. Interviews the customer, writes a WorkflowSpec, shows a plain-English summary and diagram for sign-off, then saves it through the official Workflow API when the sub-account has it, otherwise through the builder's own save endpoint in the customer's logged-in tab via Claude in Chrome. Validates, reads back, diffs and hands over a receipt. Use when the customer asks to build, change or fix a workflow or automation.
---

# Build a workflow

**Status: v1.** Captured node types: send SMS, send email (inline or from a library template),
add / remove tag, wait, update contact field, internal notification, add task, If/Else (up to 10
branches), find opportunity, create/update opportunity, update opportunity, custom webhook,
remove from workflow, go to, create contact, assign to user. Triggers: tag added, contact created, form
submitted, pipeline stage changed, inbound webhook, customer booked appointment.
Anything else: say it is not
supported yet and offer to build the rest, leaving that step for the customer to add by hand.

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/workflows-builder-traps.md`,
`${CLAUDE_PLUGIN_ROOT}/knowledge/workflow-actions-catalog.md`.

## Rules that never bend

- **Always Draft.** Heidi never publishes. Publishing is the customer's click, or an explicit
  "yes, publish it" in chat for that workflow, and even then Heidi only tells them where the toggle is.
- **One writer at a time.** An open builder tab for the same workflow auto-saves its own copy over
  ours and locks other writers for about 75 seconds. Before any save, ask the customer to close
  that workflow's builder tab. The writer refuses to run on a builder page.
- **Preflight errors block the save.** The save endpoint accepts broken graphs; preflight and the
  builder's validator are the only gates.
- **Disclose the method before using it.** The official API when it is enabled, otherwise the
  builder's own save call from the customer's tab. Never type a password or 2FA code; the customer
  is already logged in.

## Procedure

### 1. Interview
Ask only what you cannot infer. You need: what starts it (trigger and filters), each step in
order, what happens on each branch, waits, who gets notified, and the exact text of every message.
Then gather the ids the steps reference:
- pipelines and stages, users, forms, email templates, other workflows: `heidi_get_refs` returns
  all of them in one call, already shaped as the `refs` argument of `heidi_workflow_compile`
  (sections it cannot read are named in `unavailable`). Ask the customer to pick from what you list
Missing tags are fine (GoHighLevel creates them). Missing pipelines, stages, templates or forms are
not: create them first with the write tools, or change the plan.

### 2. Write the spec
A `WorkflowSpec` is JSON:

```json
{
  "name": "New lead follow-up",
  "triggers": [{ "type": "form_submitted", "formIds": ["<form id>"] }],
  "steps": [
    { "type": "sms", "body": "Hi {{contact.first_name}}, thanks for reaching out!" },
    { "type": "wait", "amount": 1, "unit": "days" },
    { "type": "find_opportunity", "pipelineId": "<pipeline id>",
      "found": [{ "type": "update_opportunity", "key": "won", "status": "won" }],
      "notFound": [
        { "type": "create_opportunity", "pipelineId": "<pipeline id>", "stageId": "<stage id>", "opportunityName": "{{contact.name}}" },
        { "type": "goto", "target": "won" }
      ] }
  ]
}
```

Step types: `add_tag {tags}`, `remove_tag {tags}`, `wait {amount, unit: minutes|hours|days}`,
`sms {body}`, `email {subject, body | html | templateId, preHeader?}`,
`update_contact_field {fields: [{field, value, title?}]}`, `notify {title, body}` (in-app, to the
contact owner), `task {title, body, dueDays}`, `create_opportunity {pipelineId, stageId,
opportunityName, source?, value?}`, `find_opportunity {pipelineId?, filters?, found, notFound}`,
`update_opportunity {status?}` (needs a find_opportunity before it, or an opportunity trigger),
`assign_user {userIds, onlyUnassigned?}`, `webhook {url, method?, rawBody?}`,
`remove_from_workflow {workflowIds?}` (default: this workflow), `goto {target: <step key>}`,
`create_contact` (first step of an inbound-webhook workflow), and
`if_else {name?, branches: [{name?, when: {tag} | {raw}, steps}], else: {name?, steps}}`.
Triggers: `contact_tag {tag}`, `contact_created`, `form_submitted {formIds}`,
`pipeline_stage_changed {pipelineId, stageId?}`, `inbound_webhook`, `appointment_booked`.

Any step can carry `key` (for go-to) and `name` (canvas label). Branching steps and go-to end
their list: GoHighLevel branches never merge back, so rejoin with go-to.

### 3. Compile, then show the customer
Run `heidi_workflow_compile` with the spec and `refs` (the ids from step 1, with names). Fix every
preflight error and compile again. Then show the customer:
- the `outline` (plain English, ids replaced by names),
- the `mermaid` diagram, rendered,
- the warnings that matter to them (premium actions, catalogue-only steps, mapping a webhook).

Ask for a clear yes. Change the spec and recompile on any edit.

### 4. Try the official API
`heidi_workflow_official_try` with the sub-account and the name (dry run first). `not_enabled` is
normal: go to step 5. When `enabled`, re-run with `dry_run: false` to create the Draft through the
official API and keep its `workflow_id`; the steps still go in through step 5, into that id.

### 5. Save in the customer's tab
1. Ask the customer to open their GoHighLevel sub-account in Chrome on any page that is **not** a
   workflow builder (the Workflows list is ideal) and to close any builder tab for this workflow.
2. With Claude in Chrome's `javascript_tool` on that tab, paste the whole of
   `${CLAUDE_PLUGIN_ROOT}/assets/inpage-workflow-save.js`. It must answer `heidi ready`.
3. Run, in the same tab:
   `await heidiSaveWorkflow({ locationId: "<sub-account id>", workflowId: <id or omit>, name: "<name>", graph: <graph from step 3> })`
   The writer creates the Draft (unless given an id), links library email templates, runs the
   builder's validator on the unsaved graph, adds the triggers, saves, then reads the workflow
   back from the server and validates again.
4. Keep the returned `readback` string (the whole graph as JSON; the tool blanks keys like
   `parentKey`, so it comes back as one string). Check `status: "draft"`, `dangling: []`,
   `checks.workflowValid: true`, `checks.assetErrors: 0`.

### 6. Read back and diff
Run `heidi_workflow_readback_diff` with the spec and the `readback` string. `ok: true` means the
saved graph is exactly what the customer approved. For a cold check later, run
`await heidiReadWorkflow({ locationId, workflowId })` in the tab and diff that.

### 7. Let the customer look
Open the `builderUrl` from the read-back in a new tab for the customer and ask them to eyeball it
(Fit to Screen shows the whole flow). Point out anything flagged under `eyeball`. For an inbound
webhook, give them the `hookUrls` and explain the mapping step (failure table). Do not edit in that
builder tab while Heidi might save again.

### 8. Receipt
Report: workflow name and id, Draft status, method used (official API or in-page), node count,
triggers, validator result, diff result, anything the customer still has to do (publish, map the
webhook, check catalogue-only steps). Publishing stays with the customer.

## Failure table

| Symptom | Cause | What to do |
|---|---|---|
| `heidi_workflow_compile` returns `ok: false` | Preflight error (missing field, bad link, unknown id, more than 10 branches, update opportunity with no find) | Fix the spec and recompile. Nothing was written. |
| `locationId ... does not match this tab's sub-account` | Customer is on another sub-account | Ask them to switch sub-account, re-run. |
| `This tab is a workflow builder` | Writer pasted into an open builder | Ask them to go to the Workflows list, paste again. |
| `Not a logged-in GoHighLevel tab` | Logged out, or not the top frame of the app | Customer logs in themselves; re-run. Never type credentials. |
| `pre-validation failed, nothing saved` | Builder validator rejected the graph (often an id from another sub-account) | Read the step id and message, fix the spec, recompile, retry with the same `workflowId`. |
| Error mentions `an empty Draft ... was created first` | Failure after the Draft was created | Fix the cause, retry passing that `workflowId` so no second Draft is made. |
| `422 ... previous changes were not committed` | A builder tab had this workflow open (builder lock) | Customer closes that builder tab, wait 90 seconds, retry. |
| `422 Your version is outdated` | Someone saved in between | Retry; the writer re-reads the version right before saving. |
| `401` after retries | Session expired or rate limited | Customer refreshes the page (stays logged in); re-run. |
| `refusing: the payload mentions "published"` | A spec or graph tried to publish | Remove it. Heidi only writes Drafts. |
| `heidi_workflow_readback_diff` shows `changed` | The saved graph differs from the approved spec (someone edited, or a partial save) | Show the customer the difference; re-save the spec into the same id if they want the approved version. |
| `validate.workflow.valid: false` after the save | Server-side check found something preflight did not | Report the message; fix and re-save into the same id. Do not publish. |
| Template email fails with `ASSET_EMAIL_TEMPLATE_NOT_FOUND` | Template id is not in this sub-account's library | Pick a template from this sub-account (refs.emailTemplates). |
| Inbound webhook trigger shows "A Mapping Reference is required" | The builder needs one sample request before it accepts the trigger | Customer posts one sample request to the hook URL, opens the trigger, clicks Fetch sample requests and picks it. |
| `heidi_workflow_official_try` says `no_scope` | Sub-account token lacks workflows.write | Use the in-page path, or add the scope. |
