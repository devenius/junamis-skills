// Frontmatter parsing shared by the agent installer and the settings loader.
// The parser is a strict subset: flat `key: value` lines between `---` fences.

import type { AgentDefinition } from "../types/index.js";

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;

/** Parses the frontmatter we control. Returns { fields, body }. */
export function parseAgent(text: string, file: string): AgentDefinition {
  const m = text.match(FRONTMATTER);
  if (!m) throw new Error(`${file}: missing frontmatter`);
  const fields: Record<string, string> = {};
  for (const line of (m[1] ?? "").split("\n")) {
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (kv && kv[1] !== undefined && kv[2] !== undefined) {
      fields[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, "$1");
    }
  }
  return { fields, body: m[2] ?? "" };
}

/** Parses an inline YAML list such as `["a", "b"]` or `[a, b]`. */
export function parseInlineList(value: string | undefined): string[] {
  if (value === undefined) return [];
  const trimmed = value.trim();
  const inner = trimmed.startsWith("[") && trimmed.endsWith("]")
    ? trimmed.slice(1, -1)
    : trimmed;
  return inner
    .split(",")
    .map((item) => item.trim().replace(/^"(.*)"$/, "$1"))
    .filter((item) => item.length > 0);
}
