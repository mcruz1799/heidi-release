---
name: conversation-ai
description: Read, create and configure GoHighLevel Conversation AI prompt-based bots from the customer's own logged-in tab - name, business name, prompt, wait time, sleep settings, model. Bots are created off and Heidi never switches one on. Use when the customer asks about their AI bot, Conversation AI, AI employee, chatbot prompt or bot settings.
---

# Conversation AI

**Status: v1 (in-page). Prompt-based bots only. Turning a bot on is always the customer's click.**

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/inpage-surfaces.md`. There is no public API for bots.

## Preconditions
- The customer accepted the in-page disclosure in this conversation. Without a yes, guide the clicks.
- Claude in Chrome is on the customer's logged-in tab, on a list page of the target sub-account
  (not the bot editor: its Save overwrites Heidi's change).

## Loading
1. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/heidi-core.js` (expect `heidi core ready`).
2. `javascript_tool`: full text of `${CLAUDE_PLUGIN_ROOT}/assets/inpage-conversation-ai.js` (expect `heidiConvAI ready`).
3. Reload or navigation wipes both: load again. "No session": customer reloads the tab, load again.

## Read
`await heidiConvAI.list(locationId)` returns `{ bots, complete, warnings }`. A full 50-row page
has `complete: false`; tell the customer the inventory may omit bots. Then use
`await heidiConvAI.get(locationId, botId)` (summary: mode, wait time, model, prompt length,
knowledge bases). `{ raw: true }` returns the full object when you need the prompt text;
summarize it rather than pasting it back whole.

## Create
1. Agree: bot name, business name, the prompt (draft it with the customer; include business facts,
   tone, what to do and not do, when to hand off to a human).
2. `await heidiConvAI.create({ locationId, name, businessName, prompt })`. It is always created **off**.
3. Verify: `verified: true`, `mode: 'off'`.

## Configure
1. Show the current values for what will change.
2. Editable: `employeeName`/`name`, `businessName`, `fullPrompt`, `personality`, `goal`,
   `instructions`, `waitTime`/`waitTimeUnit`, sleep settings, `autoPilotMaxMessages`,
   `respondToImages`/`respondToAudio`, `responseLength`, `llm`, `knowledgeBaseIds`, `summary`.
3. If the bot is **live** (mode not off): confirmation point A, then pass `confirmed: true`.
4. `await heidiConvAI.update({ locationId, botId, patch: {...} })`. Verify `verified: true`;
   `before` vs the receipt is the change.

## Turning a bot on
Never, by script. Explain it starts answering real leads, then point the customer to the bot's mode
setting in Conversation AI so they switch it on themselves. Suggest testing in the bot's test panel
first. The script refuses any mode other than off, and the guard hook blocks it too.

## Confirmation points
- **A** "Bot <name> is live (<mode>) and answering leads now. Changing <settings> takes effect on the
  next message. Go ahead?"

## Not supported yet
Actions, knowledge-base triggers, flow-based bots. Say so; guide the clicks.

## Failure table
| Symptom | Cause | Action |
|---|---|---|
| 422 naming keys | New read-only key from GoHighLevel | Report it; do not retry blindly (add the key to READONLY in the asset) |
| "not an editable bot setting" | Patch key outside the list | Use a listed key or guide the click |
| Read-back warning "does not show" | Lag, or the editor was open | `get()` again; close the editor and redo once |
| "Heidi does not switch a bot on" | Mode change requested | Customer's click (see above) |
| 404 on get right after create | New-id lag | The script retries; if it persists, `list()` |
