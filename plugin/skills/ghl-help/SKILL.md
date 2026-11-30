---
name: ghl-help
description: Answer GoHighLevel how-to and "why is this happening" questions from Heidi's knowledge base - API limits, scopes, rate limits, calendars, workflows, snapshots, pricing. Use for any GoHighLevel question that does not need a build.
---

# GoHighLevel help

**Status: v1.**

1. Find the relevant doc in `${CLAUDE_PLUGIN_ROOT}/knowledge/README.md` and read it before answering.
2. Answer plainly and specifically. Say when something is UI-only, and when a "success" response
   is known to be misleading.
3. If the answer depends on the customer's account, offer a read-only check (`heidi_check_scopes`,
   `heidi_audit_location`, `heidi_list_workflows`).
4. If the knowledge base does not cover it, say so rather than guessing.
