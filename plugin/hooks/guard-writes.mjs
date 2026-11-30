#!/usr/bin/env node
/**
 * PreToolUse guard for Heidi's MCP write tools.
 *
 * Every heidi_* write tool defaults to `dry_run: true` and returns a plan. A call with `dry_run: false`
 * actually writes to GoHighLevel, so this hook turns it into a native permission prompt naming the tool
 * and the target sub-account. Dry runs, reads and everything that is not a Heidi tool pass silently.
 *
 * Limitation: what "ask" does in bypassPermissions mode is not documented; the tools' dry-run default
 * and verify-by-id receipts still apply there.
 */

import { readFileSync } from "node:fs";

const HEIDI_TOOL = /^mcp__(?:[^_]|_(?!_))*heidi(?:[^_]|_(?!_))*__(heidi_[a-z_]+)$/;

/** The hook's answer, or null to stay silent (normal permission flow). */
export function decide(input) {
  const m = HEIDI_TOOL.exec(String(input?.tool_name ?? ""));
  if (!m) return null;
  const args = input?.tool_input ?? {};
  if (args.dry_run !== false) return null;
  const locationId = typeof args.location_id === "string" && args.location_id.trim()
    ? args.location_id
    : args.locationId;
  const where = typeof locationId === "string" && locationId.trim() ? ` in sub-account ${locationId}` : "";
  return {
    permissionDecision: "ask",
    permissionDecisionReason: `Heidi is about to apply ${m[1]}${where} (dry_run: false). Approve only if you reviewed the plan and agreed in the chat.`,
  };
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    process.exit(0);
  }
  const d = decide(input);
  if (d) process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", ...d } }));
  process.exit(0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
