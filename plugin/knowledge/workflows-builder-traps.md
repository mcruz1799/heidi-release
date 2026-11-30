# Workflow builder traps

There is no public API to read or write workflow steps. These are the builder behaviours that
most often lose work or mislead.

## Saving and verifying

- **"Saved" in the header is not proof.** Reload the page and read the canvas. Use Fit to
  Screen first; the canvas lazy-renders nodes.
- **A "Leave site?" dialog means unsaved work.** Never accept it unless you mean to discard.
- **Draft auto-save** persists manual edits. Turn it on when prompted.
- **The workflow `version` is a weak signal.** It bumps on publish and on trigger edits, but not
  for every action saved in a draft. A bump proves a save; a flat version proves nothing.
- **Publish can fail validation silently**: the toggle reverts to Draft while the header still
  says Saved. Common causes: a notification with no recipient, a task with no assignee or due
  date, a reference to a calendar, field, tag or user that does not exist in this sub-account.
- **"Published" does not mean it has a trigger.** Open the workflow and look.

## The AI builder

The "What do you want to automate?" assistant drafts good workflows, but its actions have been
observed not to persist: after a reload only the triggers remain. Treat its output as a draft to
review, never as the build.

## Structure

- **Branches can rejoin.** The `Go to` action (Internal group) jumps to another node. End each
  branch with `Go to` pointing at a shared tail and build the tail once.
- **An If/Else node caps at 10 branches.** Chain a second condition for more.
- **"Add action" inserts before its anchor.** Anchor on the END node to append, or the chain comes
  out reversed. The `+` directly under the triggers always inserts at position 1.
- **Duplicate workflow** clones the whole structure including branches; cloning a finished sibling
  is the cheapest way to build a similar one.

## Actions

- **`Create/update opportunity` has no owner field.** Chain `Add owner to opportunity`.
- **Round robin is native:** select more than one user in `Assign to user` and a "Split traffic:
  Equally" control appears.
- **`Update opportunity` does nothing without a target** in workflows whose trigger carries no
  opportunity. Put `Find opportunity` first and use its found / not-found split.
- **Remove-tag validates that the tag exists**; Add-tag creates it. Pruning tags leaves dead
  remove-tag nodes that only fail later.
- **Internal Notification needs a redirect page** (contact, conversation or opportunity). Add Task
  needs a due date value and unit. An email action with a From name needs a From email.
- **Send SMS always goes to the contact's primary phone.** It has no destination option.
- **The `Update contact field` action on Phone drops additional phones.**
- **Custom Code** has no `fetch`; use the built-in `customRequest`. It will not save until its
  in-editor test has run, and custom values are not passed during that test.
- **Inbound Webhook trigger** needs a sample request selected as the mapping reference before it
  saves. Each re-add mints a new URL.

## Triggers

- "Contact changed" offers only *has changed* / *has changed to*, and *has changed to* is
  single-select. Several values need several triggers (triggers OR together).
- Canvas trigger chips can show a misleading summary. Open the trigger to confirm its filters.
- A tag trigger may not fire for a tag added seconds after publishing.

## Email templates in workflows

Choosing a template copies its body into the step. They stay linked only if the step's "Sync
edits" box is ticked, and the default varies. The subject lives only on the step. Ticking sync on
a step holding an older body pushes that old body over the template, so re-select the template
first.

## Other platform limits

- **No static outbound IP**, ever. A vendor that allowlists IPs needs a relay you control.
- **Array functions handle flat arrays only**; flatten nested JSON upstream.
- **Custom webhook timeout and retry behaviour are undocumented.** Prefer an async relay for slow
  vendors.
- GoHighLevel appends an unsubscribe link to internal notification emails. If the recipient
  clicks it, their own alerts stop.
- A new sub-account sends email through a shared domain that often lands in spam. Set up a
  dedicated sending domain (a subdomain is fine) before trusting client-facing email.

## Saving a workflow without the builder (in-page save)

Learned building every supported node by hand and replaying the builder's own save call.

- **The save stores broken graphs.** The builder's auto-save checks fields per action but not
  structure: a link to a missing node or an unknown action type saves with 200. Only the builder's
  validator (`validate-workflows`) catches them, and it accepts an unsaved payload, so run it first.
- **Read-back match checks the saved graph content.** The writer compares each submitted node by id,
  including action attributes and links. Node order and extra server bookkeeping fields are ignored;
  a missing or changed submitted field makes `matchesPayload` false. Use the read-back diff for a
  detailed diagnosis.
- **Panel-only required fields pass every server check**, for example a notification with no
  redirect page. Preflight has to know them.
- **An open builder locks the workflow** for about 75 seconds after its last auto-save
  ("previous changes were not committed"). One writer at a time.
- **Inbound webhook trigger adds a Create contact step** as step 1 by itself, flagged until its
  field mapping is set. The hook URL ends in an id the builder mints in the browser.
- **Email from a library template** is a per-action copy: the builder first asks the email service
  to copy the template for that action and stores the copy's document id on the step. Pointing the
  step at the library template id itself also validates, but it is not what the builder does.
- **Find opportunity is a multi-path action** with fixed "Opportunity Found" / "Opportunity Not
  Found" paths, like If/Else branches. Steps under a path record the path as their parent.
- **Go to** stores only its destination node id and ends its path.
- **The Create/update opportunity action is flagged as soon to be deprecated** in favour of
  separate Create opportunity and Update opportunity actions.
- **Remove from workflow → Current workflow** stores the workflow's own id.
- **Custom webhook and Add task** carry a per-type running number shown on the canvas ("#1").
- **Assign user** cannot be saved in the builder until the sub-account has at least one user.

## Headless builder drive (notes)

- The builder opens at the `/v2/location/<id>/automation/workflow/<workflowId>` route; the app runs in a second frame on the automation-workflows host. The create call returns the id under `data.id`.
- **Add new trigger** opens a search panel (Appointments, Appointment status, Customer booked appointment, ...). Picking Customer booked appointment shows an enrol choice (contact only, contact and guests, guests only) and a Filters block with an Add filters button.
- After Add filters the field picker is a hand-made select (a `span.selected` wrapping a `div.cursor-default`, not naive-ui). A headless click on its "Select" text timed out as not visible even with force, so the "In calendar" filter, the separate Create opportunity action, other If/Else conditions and wait-until-event are still uncaptured.
