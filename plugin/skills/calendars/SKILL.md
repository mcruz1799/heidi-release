---
name: calendars
description: Create or update GoHighLevel booking calendars with booking guardrails (notice, lead time, hours) and prove they are bookable via free slots. Use when the customer asks for a booking calendar, appointment hours, or a calendar that shows no availability.
---

# Calendars

**Status: v1 procedure.**

Read first: `${CLAUDE_PLUGIN_ROOT}/knowledge/calendars.md`.

## Procedure
1. Get the sub-account's users (`heidi_audit_location` users section). A calendar needs a real
   user; a sub-account with no users cannot have one.
2. Agree name, slug, business prefix (slugs are agency-unique), duration, notice, lead time,
   days and hours.
3. `heidi_calendar_upsert` dry-run, show the plan, then apply.
4. Read the receipt: slot count over the next 7 days. Zero slots means inactive calendar, staff
   schedule (weekends often need ticking in the UI) or notice/lead settings.
5. Team member changes on an existing calendar are UI-only (the API silently ignores them).
