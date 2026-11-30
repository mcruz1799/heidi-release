# Rate limits and errors

## Limits

- **Burst:** 100 requests per 10 seconds per token. Heidi throttles itself to about 66 per 10
  seconds so retries have headroom.
- **Daily:** a separate, much higher daily cap per token. Heidi's per-task volume stays far below it.

## The misleading 401

GoHighLevel answers its burst limit with **`401 "The token is not authorized for this scope."`**,
the same body it uses for a genuinely missing scope, and not with a 429. A call that 401s
mid-run often succeeds seconds later.

Heidi therefore treats a 401 as a probable burst limit first: it backs off exponentially with
jitter (about 1s, 2s, 4s) and only reports an auth problem if the 401 survives every retry.
When it does survive, the cause is one of:

1. The token lacks the scope for that endpoint.
2. The token belongs to a different sub-account.
3. The endpoint has no write surface at all (forms, Conversation AI). No scope will fix it.

## Other responses

| Status | Meaning | Heidi's action |
|---|---|---|
| 400 / 422 | Request shape rejected (message names the field) | Not retried; reported with the body |
| 403 | Location not accessible from this token, or Cloudflare | Not retried; check the token's sub-account |
| 404 | No such object, or no such route | Not retried |
| 429 | Rate limited | Retried, honouring `Retry-After` |
| 5xx | Transient | Retried with backoff |

## Cloudflare

The API sits behind Cloudflare, which blocks some default HTTP library user agents with error
1010. Heidi sends a plain curl-style user agent on every call.

## "Success" that is not success

- A **201 on a brand-new sub-account** can be invisible to list and search for ~30 minutes. Read
  the object back by id instead. See [subaccounts-and-users.md](subaccounts-and-users.md).
- **`PUT /users/{id}` with a phone** returns `200 {"succeeded": true}` but the body is an OTP
  challenge. Nothing was saved.
- **`PUT /calendars/{id}` with new team members** returns 200 and changes nothing.
- **A custom field `PUT` adding options to a TEXT field** returns 200 and changes nothing.

This is why every Heidi write tool reads the object back by id before reporting success.

## Pagination quirks

- `GET /contacts/` paginates with `startAfter` (epoch milliseconds) plus `startAfterId`.
- `/conversations/search` ignores numeric offsets; the cursor is `startAfterDate` plus
  `startAfterId` from the last row.
