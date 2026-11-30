# Heidi

Heidi is a conversational GoHighLevel agent for agency owners. It runs inside your own Claude Code
and talks to GoHighLevel through Private Integration Tokens that you create and that stay on your
machine. Heidi's makers never see or store your credentials.

## What it does

- **Audits** a sub-account read-only and produces a Keep / Fix / Rebuild / Retire matrix.
- **Provisions** sub-accounts (optionally from a snapshot) and seeds custom fields, custom values,
  pipelines, calendars and users.
- **Answers** GoHighLevel questions from a knowledge base written from real builds.
- **Plans workflows** and, with your consent, builds them in your own logged-in browser tab.

Every write is a dry run first. When you approve, Heidi writes, then reads each object back by id
before calling it done.

## Setup

1. Install (private beta: your install link is sent with your invite): `/plugin marketplace add <link
   from your invite>`, then `/plugin install heidi@heidi`.
2. Ask Heidi to "set me up". It walks you through creating tokens with the right scopes.
3. In your own terminal, run `node <plugin folder>/server/heidi-mcp.mjs setup` and paste the
   tokens there. They are saved to `~/.heidi/credentials.json` with owner-only permissions.

Requires Node 22 or newer.

## Plans

- **Founding beta**: free for 60 days, in exchange for a feedback call at the end.
- **Pro**: $497 one-time onboarding setup (a 30 minute install-and-first-audit call) plus $149 per
  month per agency, unlimited sub-accounts.
- **Pro annual**: $1,490 per year (two months free), same setup fee.

Your plan lives in a signed licence file on your machine. Checking it makes no network call and never
reads your tokens. `heidi_credentials_status` shows the plan name and days left.
