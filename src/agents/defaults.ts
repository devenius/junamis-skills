// The package defaults: `library/agents/<name>.md` is the source of truth for
// an agent's body, description, default model, default fallback chain, and the
// library skills it owns.

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseAgent, parseInlineList } from "./frontmatter.js";

export interface AgentDefault {
  readonly name: string;
  readonly description: string;
  readonly model: string | null;
  readonly fallback_models: readonly string[];
  readonly skills: readonly string[];
  /** The full Markdown, frontmatter included. */
  readonly text: string;
}

/** Reads every built-in agent under `<libraryRoot>/agents`. */
export async function readAgentDefaults(libraryRoot: string): Promise<Map<string, AgentDefault>> {
  const cached = defaultsCache.get(libraryRoot);
  if (cached) return cached;
  const loading = loadAgentDefaults(libraryRoot);
  defaultsCache.set(libraryRoot, loading);
  return loading;
}

// The package defaults do not change while a process runs; caching them keeps
// every command from re-reading nine files (and matters on slow filesystems).
const defaultsCache = new Map<string, Promise<Map<string, AgentDefault>>>();

async function loadAgentDefaults(libraryRoot: string): Promise<Map<string, AgentDefault>> {
  const dir = join(libraryRoot, "agents");
  const files = (await readdir(dir)).filter((file) => file.endsWith(".md")).sort();
  const out = new Map<string, AgentDefault>();
  for (const file of files) {
    const name = file.replace(/\.md$/, "");
    const text = await readFile(join(dir, file), "utf8");
    const { fields } = parseAgent(text, file);
    const description = fields["description"];
    if (description === undefined) throw new Error(`${file}: description is required`);
    out.set(name, {
      name,
      description,
      model: fields["model"] ?? null,
      fallback_models: parseInlineList(fields["fallback_models"]),
      skills: parseInlineList(fields["skills"]),
      text,
    });
  }
  return out;
}
