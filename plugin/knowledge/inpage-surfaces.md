# In-page surfaces: what Heidi does in your own GoHighLevel tab

GoHighLevel's public API cannot create snapshots, forms, surveys, funnel pages or Conversation AI
bots, and it cannot create a sub-account's Private Integration token. The GoHighLevel app itself
does all of these through its own internal endpoints. Heidi can call those same endpoints from
**your** logged-in browser tab, through Claude in Chrome, using the session you are already logged
in with. Nothing is sent anywhere else, and Heidi never sees your password.

## Disclosure (shown to the customer before the first in-page action)

> Some of what you asked for has no official GoHighLevel API. With your OK, Heidi will run small
> scripts in your own logged-in GoHighLevel tab that call the same internal endpoints the
> GoHighLevel app uses when you click Save. Please know:
> - **These endpoints are undocumented.** GoHighLevel can change them without notice, and a script
>   that worked yesterday may stop working. Heidi checks every change by reading it back and tells
>   you when something did not stick.
> - **This is a gray area of GoHighLevel's terms of service.** It uses your own session, in your own
>   account, for things you could click yourself, but it is not an official integration. Decide
>   whether you are comfortable with that. You can say no and Heidi will walk you through the clicks
>   instead.
> - **Heidi never publishes, deletes, overwrites or switches anything on without asking you first**,
>   and your Claude Code will show its own approval prompt for those steps.

Record the customer's answer. Without a yes, use the guided-click fallback.

## What works in-page

| Surface | Asset | Can do | Never does on its own |
|---|---|---|---|
| Snapshots (agency admin) | `inpage-snapshots.js` | Pick assets, cut a snapshot, refresh a version, list contents and versions, check conflicts, push into sub-accounts | Delete, overwrite on push, replace a whole selection |
| Forms and surveys | `inpage-forms.js` | Create a form with standard and custom contact fields (text, dropdown, multi dropdown, date, checkbox, phone, money), submit button and submit action; create a survey with slides; change a form | Change an existing form without an OK |
| Email templates | `inpage-email.js` | List templates, create a plain-text template with content, replace the content of a plain-text template | Touch code or drag-and-drop templates, delete |
| Funnels | `inpage-funnels.js` | Create a funnel, add a step (creates its page), save page content with a headline, read a page back | Publish, domains, replace a page that has content |
| Conversation AI | `inpage-conversation-ai.js` | List, read, create (off) and configure prompt-based bots | Switch a bot on |
| Private Integration token | `inpage-private-integration.js` | Create a sub-account token with the scopes you approve, list, revoke | Show the token in chat |
| Audit reads | `inpage-audit.js` | Workflow graph summaries, forms, funnels, bots, with findings | Any write |
| Workflows | `inpage-workflow-save.js` | See the build-workflow skill | Publish |

## How the scripts run

1. Open a list page of the right sub-account (for example Contacts) in the top frame. Not a
   builder, not an iframe.
2. Load `heidi-core.js` with one `javascript_tool` call. It answers `heidi core ready`, or says why
   the page is not usable.
3. Load the surface asset with a second call (`heidiSnapshot ready`, and so on).
4. Call its functions. Every call returns a JSON receipt: `{ ok, op, verified, warnings, ... }`.
5. A reload or navigation wipes both: load them again.

The core refuses to run on hosts that are not the GoHighLevel app (`app.gohighlevel.com`,
`app.leadconnectorhq.com`, or a white-label app domain that carries the app's own session), inside
builders, in iframes and on logged-out tabs. Every call checks that the `locationId` it was given is
the sub-account the tab is showing.

## Sign-in on the tab

The scripts use, in order: the app's own session helper, the session cookie, then the app's ID
token. If a call says there is no session (the browser tool can block reading some of these), ask
the customer to **reload the GoHighLevel tab**, then load the core again. If it still fails, ask
them to log out and back in. Never ask for a password or a code.

## Results never carry credentials

No receipt contains a token, cookie or session value. Claude in Chrome also blanks any returned
field whose **name** looks sensitive (token, auth, key, secret, cookie, password), so the scripts
rename such keys before returning (for example `worksOnApi`, not `tokenWorks`).

## Traps proven in testing

- **Read-after-write lag.** A brand-new form or survey returns 404 on its first save for 1-3 s,
  then reads show the old version for a few more seconds. The scripts retry and poll until the
  read-back shows the change. Do not re-create because a read looked empty.
- **Open builders win.** A builder that has the same object open saves its in-memory copy over
  Heidi's change. Close it first, and reload it afterwards to see the result.
- **Editor routes.** Probed live with throwaway objects: the form editor lives at
  `/v2/location/<id>/form-builder-v2/<formId>` and the survey editor at
  `/v2/location/<id>/survey-builder-v2/<surveyId>`. Guessed variants (`form-builder/`,
  `forms/builder/`, `survey-builder/`, `surveys/builder/`) load the app's empty shell with no
  redirect and no error, so a URL that "opens" proves nothing; compare the page against a known-bad
  path. Conversation AI lives under `/ai-agents/conversation-ai`; `/conversation-ai/bots` is not a
  route. The core's builder-tab guard already matches the two editor prefixes.
- **Funnel step pages.** A funnel opens at `/v2/location/<id>/funnels-websites/funnels/<funnelId>`
  and redirects to `.../steps/<stepId>/overview`; `.../steps/<stepId>` renders the step view with the
  normal app chrome, so it is a list-style page and safe for Heidi. Guessed editor routes
  (`page-builder/<pageId>`, `.../steps/<stepId>/editor`, `funnel-builder/<pageId>`) all return the
  empty app shell. Clicking the step view's Edit button navigates the same tab to
  `/location/<id>/page-builder/<pageId>`: no `/v2` prefix, so a `/v2/location/.../page-builder/...`
  guess never opens it. The core's `/page-builder/` guard matches both forms.
- **Email templates.** Deep links to `.../marketing/emails/templates` and `.../emails/templates` land on the
  Emails dashboard with a "Try again" banner. The list opens by clicking Marketing, Emails, then the
  Templates tab, which settles on `/v2/location/<id>/marketing/emails/all` (a New button, a Type column).
  New offers Blank template, then "Select your editing experience": Code editor, Design editor or Plain
  text editor. The plain-text choice sends `POST /emails/builder` with `{ locationId, type: "html",
  updatedBy, title, isPlainText: true, language }` and opens
  `/v2/location/<id>/marketing/emails/templates/<templateId>/editor`. The editor autosaves through
  `POST /emails/builder/data` with `{ locationId, templateId, updatedBy, html, editorType: "html",
  isPlainText: true, previewText }`. `DELETE /emails/builder/<locationId>/<templateId>` removes one.
  A location token with only `emails/builder.readonly` gets 401 on the delete (the scope picker offers no
  working write scope we could prove), so the writes go through the page session, as `inpage-email.js` does.
  The list row has id, name, isPlainText, version (2 after the first content save) and lastUpdated, but the
  saved body is only reachable by a storage URL, so verification is the row plus its version.
- **Survey logic lives behind a choice field.** In the survey builder (top frame), drag a Radio element
  from the palette onto a slide (scroll it into view first); its settings then show "Open Conditional
  Logic", which opens a Conditions panel. "Add New Condition" offers Redirect to URL, Display custom
  message, Disqualify lead, Show/Hide Fields and Jump To. The Jump To form reads "If [field] isEqualTo
  [value] Then jump to a slide" with its own Save. The panel's Save only stages the condition; the
  survey's own top Save then persists it. Captured shape, in the survey's `formData.form.conditionalLogic`:
  `[{ conditionalOperation: "then", conditions: [{ selectedField: "radio_xxxx" (the RADIO custom field's key without
  `contact.`), selectedOperation: "isEqualTo", inputValue: "Option 1" }], outcome: { type: "jumpTo",
  jumpTarget: "<slide id>", jumpTargetType: "slide", value: "" } }]`, with `surveyLogicLinkById: true`
  on the survey data. The select lists are naive-ui menus teleported to `.v-binder-follower-content`;
  pick the If field first, then the value becomes a select of the Radio's options. The Then list shows
  slides as "P1 - One". Saving the
  survey with a Radio on it creates a RADIO custom field in the survey's folder (a `POST` to
  custom fields with `showInForms`) before the survey `POST`, so a probe leaves that field behind. The
  field picker in the Jump To form lists only saved fields, and the palette drag is flaky (retry it
  until the Radio shows on the slide; a retry can drop a second Radio).
  **Writing it without the builder:** a RADIO custom field made through the API and placed in
  `slideData` like the other custom types (`type: "radio"`, `tag` = the field id, `picklistOptions`,
  `optionDisplayType: "TEXT_ONLY"`) plus `form.conditionalLogic` in the shape above saves and reads back
  in full; the slide id used by `jumpTarget` is the slide's own `id` in the survey data. The read-back
  returns object keys sorted, so compare the logic structurally, not as a string.
- **Custom fields in forms.** The form builder renders inside an iframe (the top frame body is empty),
  so look for controls in the child frame. Custom contact fields sit under the sidebar's "Add Object
  Fields" panel, grouped by folder; search by name, open the folder, then drag the field onto the form
  (clicking only selects it). The saved form stores the field with the custom field's **id as `tag`**,
  plus `fieldKey` (`contact.<key>`), `hiddenFieldQueryKey` (the key without the prefix),
  `standard: false` and `type: "text"` for a single-line text field. Other proven types (`type` is the
  lower-cased data type): dropdown `single_options` with `picklistOptions`; `checkbox` with
  `picklistOptions` and `optionDisplayType: "TEXT_ONLY"`; `date` with `format: "YYYY-MM-DD"`,
  `separator: "-"`, `timeFormat: "24"`, `defaultTime: "none"`. Creating a dropdown or checkbox custom
  field without `options` is a 400. Multi dropdown `multiple_options` takes `picklistOptions` only;
  `phone` adds `enableCountryPicker: false`; `monetory` (the enforced spelling) adds nothing. File
  upload is not captured.
- **Snapshot "excluded categories" trap.** A snapshot whose request lists a selected category as
  excluded is created with no error and **no content**. The script derives the exclusions from the
  selection and reads the contents back; an empty snapshot is reported `ok: false`.
- **Push defaults skip conflicts.** Objects that already exist in the destination are left alone
  unless you choose to overwrite a category. Overwriting a workflow keeps its id, reverts local
  edits and leaves it Draft. Overwriting tags changes nothing visible.
- **Pushed workflows arrive as Draft**, and users, calendar team members and custom value values do
  not carry. See `snapshots.md` for the post-load fixes.
- **A bare form saves and then renders as an empty canvas.** The full layout object and a complete
  submit button are required; the script always sends both. Standard contact fields and custom fields of type text, dropdown, multi dropdown, date, checkbox, phone and money are proven; other custom field types throw.
- **Funnel pages:** the heading and the link button are proven. Other elements need one captured save each.
  Publishing stays a customer click.
- **Funnel page builder (captured headless).** The builder at `/location/<id>/page-builder/<pageId>` renders
  inside a second iframe; the top frame is an empty shell with a "Try again" control. The add-elements button
  opens a Quick Add panel (Sections, Rows, Elements ...); clicking Button there adds a new section (1-column
  row > column > button) after the existing ones, and the save is `POST /funnels/builder/autosave/<pageId>`
  with the same body the script sends. The button element is `meta: "button"`, `tagName: "c-button"`, text in
  `extra.text.value`, the click action in `extra.action.value` (default `openPopup`; `visitWebsite` reads
  `extra.visitWebsite.value = { url, newTab }`). The section's CSS lives in its own `general.sectionStyles`
  and the new section carries the next `sequence` number. `saveButtonPage` builds exactly that section and
  verifies the text, action and target on a fresh read-back. The Button Actions control is a native select
  ("link to") whose option values are `openPopup`, `url` (Website URL; `visitWebsite.value = { url, newTab }`),
  `download-file`, `show-hide-element`, `scroll-to-element`, `go-to-funnel-step`, `go-to-next-funnel-step`,
  `sell-product`, `click-to-call` and `click-to-sms` (both save the number in `extra.phoneNumber.value`),
  `click-to-mail` (`extra.emailAddress.value`), `go-to-membership`, `add-to-cart`, `buy-now`,
  `go-to-product-collection`. The asset writes the native `url` value (an earlier build wrote `visitWebsite`,
  which is not an option in the select). Proven and built: link, call, SMS, email, go to step (the Funnel
  Step select lists the funnel's other steps by id; saving writes `action: go-to-funnel-step` and the chosen
  step id in `extra.stepPath.value`; the select is empty in a one-step funnel). Not captured: scroll to element
  (choosing it saves `action: scroll-to-element` with an empty `scrollToElement` string and no extra control appears in the panel, even though the page has a headline element; the target may need an element with a custom id set first), popup, download. Probe: `evals/tools/probe-funnel-button-actions.ts`.
- **Funnel image element (captured headless).** Quick Add lists Image far down the Elements list (scroll the
  panel; the card reports no bounding box until then). Clicking it adds a section with an image element
  (`meta: "image"`, `tagName: "c-image"`) and no upload dialog: the builder fills a stock CDN placeholder in
  `extra.imageProperties.value = { url, altText, compression }`, and `extra.imageActions.value` is `none`.
  `saveImagePage` writes an https URL and alt text into that slot and verifies both on a fresh read-back.
  Uploading a file to the media library and link actions on images are not proven.
- **Conversation AI updates send the whole bot.** The server rejects read-only keys; the script
  strips them. Turning a bot on answers real leads, so it stays the customer's click.
- **Private Integration tokens are shown once.** Heidi's script keeps the token inside the page
  and shows a small panel with a Copy button on the customer's screen; the customer pastes it into
  `heidi-mcp setup` in their own terminal. Proven for agency-admin users only; other users may not
  be allowed to create integrations. Mint and revoke receipts keep the integration id but remain
  unverified until a manual by-id check in Settings > Private Integrations; a list row or absence
  from a list cannot verify the write.
- **Snapshots are agency-level.** Only an agency admin can cut or push them.
- **Funnel Form element (built via the page data, not the picker).** Quick Add > Form (scroll the card into
  view first) adds a section whose element has `meta: "form"`, `tagName: "c-form"` and
  `extra.formId.value: ""`, `extra.action.value: "none"`, `extra.visitWebsite.value: {url, newTab}`. The form
  picker is a custom `hr-select` ("Select") that never opened headless (mouse and keyboard, five attempts), so
  the pick itself was not captured. Instead the form id was written into `extra.formId.value` through the
  autosave endpoint; the save verified by read-back, and reopening the builder rendered the form (its name
  appeared on the canvas). `heidiFunnel.saveFormPage` does exactly that and first checks the form exists in the
  sub-account. Form styling and the after-submit action stay at defaults. Probe: `evals/tools/probe-funnel-form.ts`.
- **Element ids for scroll to element.** The headline's General and Styles tabs show no custom id or class input,
  so there is no way to name an element headless (`evals/tools/probe-funnel-scroll-target.ts`). Elements do carry
  a generated `id` (e.g. `form-<10 chars>`) in the saved page data; whether the Scroll to Element picker lists
  those is unconfirmed.
- **The funnel list can lag a create.** A funnel read straight after its create was once missing from
  `funnels/funnel/list` (the add-step check refused). A probe that polled the list right after a create found it
  on the first read, so the lag is intermittent. `addStep` now re-reads the list for a bounded time (about six
  reads, a second apart) before refusing, and never re-creates the funnel. An incomplete list (100+ rows or a
  next page) still refuses at once. Probe: `evals/tools/probe-funnel-list.ts`.

## Confirmation and the guard hook

Destructive calls (delete, overwrite, push into sub-accounts, replace content, create or revoke a
token) need `confirmed: true`, which Heidi adds only after the customer says yes in chat to the
exact change. Heidi's plugin hook blocks such a call without it, and with it shows Claude Code's own
approval prompt. In a session running with permission prompts bypassed, that prompt may not
appear; the block and the scripts' own checks still apply.
