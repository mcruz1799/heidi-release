# Authentication and scopes

Heidi authenticates with **Private Integration Tokens** (PITs) that you create in your own
GoHighLevel account. They are stored only on your machine in `~/.heidi/credentials.json`
(mode 600). Heidi's servers never see them.

## Two kinds of token

| Token | Created in | Reaches | Needed for |
|---|---|---|---|
| **Agency PIT** | Agency view > Settings > Private Integrations | Every sub-account your agency owns | Creating sub-accounts, editing a business profile (`locations.write`), listing sub-accounts and snapshots |
| **Sub-account PIT** | Inside the sub-account > Settings > Private Integrations | That one sub-account only | Custom values, users, and most day-to-day work |

### Rules that decide which token a call needs

- **The agency token is refused for custom values.** `GET /locations/{id}/customValues` returns
  401 with the agency token and works with the sub-account token.
- **`locations.write` is agency-only.** A sub-account token cannot create a sub-account or
  edit the business profile.
- **The agency token cannot call `/users/`** ("Token's user type mismatch"). Users are created
  with the sub-account's own token.
- **A sub-account token reaches only its own sub-account.** Calling another location returns
  401/403 "location not accessible from this token".
- **White-label sub-accounts owned by another agency** are invisible to your agency token. They
  need their own sub-account token.

Heidi picks the right token per call. When the one it needs is missing, it tells you which to
create.

## Scope traps

- **Pipelines have their own scopes.** `pipelines.create` (POST), `pipelines.write` (PUT/DELETE)
  and `pipelines.readonly` (GET one). Listing pipelines needs `opportunities.readonly`.
  `opportunities.write` alone does not create pipelines.
- **Custom objects** use `objects/schema.readonly|write` and `objects/record.readonly|write`,
  not `objects.readonly`.
- **Forms are read-only no matter what.** Ticking `forms.write` unlocks nothing but file upload.
- **Editing an existing PIT's scopes rotates the token.** Choose "expire later" and the old
  token keeps working for 7 days while you swap in the new one.
- **The scope picker's "Select all" ignores the search filter.** Watch the "N of M selected"
  counter, not the checkboxes, which can render stale after a bulk toggle.

## Never do

- Never paste a token into a chat, a ticket, a workflow field, or a shared document.
- Never give Heidi your GoHighLevel password or a 2FA code. Heidi never types either; you log
  in yourself.
