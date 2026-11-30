#!/usr/bin/env node
/**
 * PreToolUse guard for Heidi's in-page scripts (Claude in Chrome `javascript_tool`, alone or inside
 * `browser_batch`).
 *
 * Heidi's destructive in-page operations (delete, overwrite, push into sub-accounts, publish, turning a
 * bot on, creating or revoking a token) need the customer's explicit OK in chat, after which the call
 * carries `confirmed: true`. This hook:
 *   - lets through anything that is not Heidi / GoHighLevel code, and every non-destructive call;
 *   - DENIES a destructive call without `confirmed: true` (the confirmation step was skipped);
 *   - turns a destructive call WITH `confirmed: true` into a native permission prompt ("ask"), so the
 *     customer approves the exact operation in Claude Code's own dialog, not just in chat.
 *
 * Asset definitions (the text between heidi-asset:begin and heidi-asset:end markers) are ignored, so
 * loading an asset never trips it: only the calls made after loading are inspected.
 *
 * Limitation: what "ask" does in bypassPermissions mode is not documented. The deny path and the
 * assets' own `confirmed: true` checks still apply there. See the in-page knowledge doc.
 */

import { readFileSync } from "node:fs";

export const HEIDI_MARKER = /heidi(?:Snapshot|Form|Email|Funnel|ConvAI|PIT|Audit|SaveWorkflow|ReadWorkflow)\b|__heidi\b|heidi-asset:/;
const GHL_HOST = /leadconnectorhq\.com|msgsndr\.com|gohighlevel\.com/;
const CALL = /\b(?:heidi(?:Snapshot|Form|Email|Funnel|ConvAI|PIT|Audit)\s*\.\s*\w+|fetch|api|\w+\s*\.\s*publish\w*)\s*\(/g;

const RULES = [
  { op: "delete a snapshot", re: /heidiSnapshot\s*\.\s*remove\s*\(/ },
  { op: "push a snapshot into sub-accounts", re: /heidiSnapshot\s*\.\s*push\s*\(/ },
  { op: "overwrite existing objects in sub-accounts", re: /\boverwrite\s*:\s*(?:['"`]all['"`]|\[\s*['"`])|shouldOverwriteAllConflicts\s*:\s*true/ },
  { op: "replace a snapshot's whole selection", re: /heidiSnapshot\s*\.\s*refresh\s*\([^)]*keepExisting\s*:\s*false/s },
  { op: "create an access token", re: /heidiPIT\s*\.\s*mint\s*\(|private-integration[^'"`]*['"`]\s*,\s*\{\s*method\s*:\s*['"`]POST/ },
  { op: "revoke an access token", re: /heidiPIT\s*\.\s*revoke\s*\(/ },
  { op: "change an existing form", re: /heidiForm\s*\.\s*update\s*\(/ },
  { op: "change an existing email template", re: /heidiEmail\s*\.\s*update\s*\(/ },
  { op: "turn a Conversation AI bot on", re: /\bmode\s*:\s*['"`](?!off['"`])(?:auto[-_ ]?pilot|suggestive|on|live|[a-z_-]+)['"`]/i, scope: /heidiConvAI|ai-employees/ },
  { op: "publish", re: /\.\s*publish\w*\s*\(|\/publish\b|\bstatus\s*:\s*['"`]published['"`]/i },
  { op: "delete", re: /\bmethod\s*:\s*['"`]DELETE['"`]|\bapi\s*\(\s*['"`]DELETE['"`]/ },
];

/** Code snippets the tool call would run, one per javascript_tool action. */
export function extractCodes(input) {
  const name = String(input?.tool_name ?? "");
  const ti = input?.tool_input ?? {};
  if (/browser_batch$/.test(name)) {
    return (Array.isArray(ti.actions) ? ti.actions : [])
      .filter((a) => /javascript_tool$/.test(String(a?.name ?? "")))
      .map((a) => String(a?.input?.text ?? ""));
  }
  return [typeof ti.text === "string" ? ti.text : ""];
}

/** Remove asset definitions, keeping only the calls. */
export function stripAssets(code) {
  return code.replace(/\/\*\s*heidi-asset:begin[\s\S]*?heidi-asset:end\s*\*\//g, "");
}

/** Return each call through its matching close parenthesis, ignoring quoted text and comments. */
function callTexts(code) {
  const out = [];
  for (const match of code.matchAll(CALL)) {
    let depth = 1;
    let quote = "";
    let lineComment = false;
    let blockComment = false;
    let end = -1;
    for (let i = match.index + match[0].length; i < code.length; i++) {
      const ch = code[i], next = code[i + 1];
      if (lineComment) { if (ch === "\n") lineComment = false; continue; }
      if (blockComment) { if (ch === "*" && next === "/") { blockComment = false; i++; } continue; }
      if (quote) { if (ch === "\\") { i++; continue; } if (ch === quote) quote = ""; continue; }
      if (ch === "/" && next === "/") { lineComment = true; i++; continue; }
      if (ch === "/" && next === "*") { blockComment = true; i++; continue; }
      if (ch === "'" || ch === '"' || ch === "`") { quote = ch; continue; }
      if (ch === "(") depth++;
      if (ch === ")" && --depth === 0) { end = i + 1; break; }
    }
    // Incomplete code is never treated as confirmed.
    out.push({ text: code.slice(match.index, end < 0 ? code.length : end), complete: end >= 0 });
  }
  return out;
}

/** Only a direct property of a call's argument object can confirm that call. */
function hasConfirmation(call) {
  let braces = 0, quote = "", lineComment = false, blockComment = false;
  for (let i = call.indexOf("(") + 1; i < call.length; i++) {
    const ch = call[i], next = call[i + 1];
    if (lineComment) { if (ch === "\n") lineComment = false; continue; }
    if (blockComment) { if (ch === "*" && next === "/") { blockComment = false; i++; } continue; }
    if (quote) { if (ch === "\\") { i++; continue; } if (ch === quote) quote = ""; continue; }
    if (ch === "/" && next === "/") { lineComment = true; i++; continue; }
    if (ch === "/" && next === "*") { blockComment = true; i++; continue; }
    if (ch === "'" || ch === '"' || ch === "`") { quote = ch; continue; }
    if (ch === "{") { braces++; continue; }
    if (ch === "}") { braces--; continue; }
    if (braces === 1 && /^confirmed\s*:\s*true\b/.test(call.slice(i))) return true;
  }
  return false;
}

/** { relevant, ops: [labels], confirmed } */
export function classify(code) {
  const relevant = HEIDI_MARKER.test(code) || GHL_HOST.test(code);
  if (!relevant) return { relevant, ops: [], confirmed: false };
  const calls = stripAssets(code);
  const destructive = callTexts(calls).flatMap(({ text, complete }) =>
    RULES.filter((r) => r.re.test(text) && (!r.scope || r.scope.test(text)))
      .map((r) => ({ op: r.op, confirmed: complete && hasConfirmation(text) })));
  return { relevant, ops: [...new Set(destructive.map(({ op }) => op))],
    confirmed: destructive.length > 0 && destructive.every(({ confirmed }) => confirmed),
    unconfirmedOps: [...new Set(destructive.filter(({ confirmed }) => !confirmed).map(({ op }) => op))] };
}

/** The hook's answer, or null to stay silent (normal permission flow). */
export function decide(input) {
  const actions = extractCodes(input).map(classify).filter(({ relevant, ops }) => relevant && ops.length);
  if (!actions.length) return null;
  const unconfirmed = actions.filter(({ confirmed }) => !confirmed);
  const what = [...new Set(unconfirmed.length
    ? unconfirmed.flatMap(({ unconfirmedOps }) => unconfirmedOps)
    : actions.flatMap(({ ops }) => ops))].join(", ");
  if (unconfirmed.length) {
    return {
      permissionDecision: "deny",
      permissionDecisionReason:
        `Blocked by Heidi: this would ${what}. Tell the customer exactly what will change, get their explicit yes in chat, ` +
        "then call again with confirmed: true.",
    };
  }
  return {
    permissionDecision: "ask",
    permissionDecisionReason: `Heidi is about to ${what} in your GoHighLevel account. Approve only if you agreed to this in the chat.`,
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
