# Calendars

The Calendars API pins `Version: 2021-04-15`.

## Shape traps

- **A real team member is mandatory.** `POST /calendars/` fails with "No team member found"
  unless `teamMembers` carries a real user id from this sub-account. GoHighLevel never
  auto-assigns, and a sub-account with no users cannot have calendars.
- **`openHours` needs one entry per day.** A single entry with `daysOfTheWeek: [1,2,3,4,5]`
  returns 422 "must be a valid day of week", even though a GET returns exactly that shape.
- **The slug key is `widgetSlug`.** A plain `slug` is silently ignored and GoHighLevel invents one.
- **Slugs are unique across the whole agency**, not per sub-account. "Calendar slug is already
  taken" can appear on a sub-account that has no such calendar. Heidi always prefixes slugs with
  a business prefix.
- `locationId` is rejected on update.
- 24:00 is not a legal time; express "until midnight" as 23:59.
- The API has its own misspelling, `appoinmentPerSlot`; Heidi sends both spellings.

## Silent no-ops

- **Changing `teamMembers` with `PUT` returns 200 and changes nothing.** Change team members in
  the calendar settings UI.
- **Weekend days can be accepted and not take effect.** The write succeeds and the GET echoes the
  days back, but the staff member's availability schedule may still say weekdays, and that
  schedule is what booking honours. Tick the days on the staff availability schedule in the UI.

## How to verify a calendar

Never trust the calendar GET for bookability. Ask for free slots:

```
GET /calendars/{id}/free-slots?startDate=<ms>&endDate=<ms>&timezone=<IANA tz>
```

The slot count is the honest signal. Heidi checks the next 7 days after every calendar write.

## Behaviour worth knowing

- A calendar with `autoConfirm` lands bookings directly on `confirmed`.
- Workflow "Appointment status" filters are single-select (`new`, `confirmed`, `cancelled`,
  `showed`, `no-show`, `invalid`; there is no "booked"). Matching several needs several triggers.
- Calendar round robin distributes appointment slots; it is a different feature from the
  workflow "Assign to user" round robin, which distributes contact ownership.
- After a snapshot install, calendars arrive inactive with no team members and cannot be switched
  on until a team member is added. See [snapshots.md](snapshots.md).
