#!/usr/bin/env node
/**
 * PreToolUse guard: keeps Heidi's local credentials file out of the conversation.
 *
 * The MCP server reads ~/.heidi/credentials.json itself. Claude never needs to read,
 * print, grep, copy or edit it, so any tool call that touches it is blocked (exit 2,
 * reason on stderr). Tokens are only ever entered by the customer, in their own editor.
 */

import { readFileSync } from "node:fs";

export const PROTECTED = [/\.heidi[\\/]+credentials\.json/i, /HEIDI_CREDENTIALS/];

export function touchesCredentials(input) {
  const ti = input?.tool_input ?? {};
  const haystack = [ti.file_path, ti.path, ti.command, ti.pattern, ti.notebook_path]
    .filter((v) => typeof v === "string")
    .join("\n");
  return PROTECTED.some((re) => re.test(haystack));
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    process.exit(0);
  }
  if (touchesCredentials(input)) {
    process.stderr.write(
      "Blocked by Heidi: the credentials file holds the customer's GoHighLevel tokens and stays out of the " +
        "conversation. The heidi MCP server reads it directly. Ask the customer to edit it themselves.\n",
    );
    process.exit(2);
  }
  process.exit(0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
