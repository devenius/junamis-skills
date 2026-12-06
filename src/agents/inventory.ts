// Discovers library agents, OpenCode built-ins, user agents, and inline agents.
// Project scope wins over global for the same ID.

import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, relative, resolve } from "node:path";
import { homeDir } from "../paths.js";
import { isRecord, parseJsonUnknown } from "../types/guards.js";

export type AgentSource = "library" | "opencode-builtin" | "opencode-global" | "opencode-project" | "opencode-inline";

export interface AgentInfo {
  readonly id: string;
  readonly source: AgentSource;
  readonly scope: "global" | "project" | "builtin";
  readonly path: string | null;
  readonly mode: "primary" | "subagent" | "all";
  readonly dispatchable: boolean;
  readonly description: string;
  readonly shadowed_by: string | null;
}

const BUILTINS: AgentInfo[] = [
  { id: "build", source: "opencode-builtin", scope: "builtin", path: null, mode: "primary", dispatchable: false, description: "Built-in coding agent", shadowed_by: null },
  { id: "plan", source: "opencode-builtin", scope: "builtin", path: null, mode: "primary", dispatchable: false, description: "Built-in planning agent", shadowed_by: null },
  { id: "general", source: "opencode-builtin", scope: "builtin", path: null, mode: "subagent", dispatchable: true, description: "Built-in general subagent", shadowed_by: null },
  { id: "explore", source: "opencode-builtin", scope: "builtin", path: null, mode: "subagent", dispatchable: true, description: "Built-in read-only exploration subagent", shadowed_by: null },
];

function frontmatter(text: string): Record<string, string> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return {};
  const out: Record<string, string> = {};
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const kv = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line);
    if (kv && kv[1] !== undefined) out[kv[1]] = (kv[2] ?? "").trim().replace(/^"(.*)"$/, "$1");
  }
  return out;
}

async function walk(dir: string): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walk(path));
    else if (entry.isFile() && entry.name.endsWith(".md")) out.push(path);
  }
  return out.sort();
}

function idFromPath(root: string, file: string): string {
  return relative(root, file).replace(/\\/g, "/").replace(/\.md$/, "");
}

async function fromDir(root: string, source: AgentSource, scope: "global" | "project"): Promise<AgentInfo[]> {
  const out: AgentInfo[] = [];
  for (const file of await walk(root)) {
    const fm = frontmatter(await readFile(file, "utf8"));
    const mode = fm["mode"] === "primary" || fm["mode"] === "subagent" || fm["mode"] === "all"
      ? fm["mode"]
      : "primary";
    const disabled = fm["disabled"] === "true";
    const hidden = fm["hidden"] === "true";
    out.push({
      id: fm["name"] ?? idFromPath(root, file),
      source,
      scope,
      path: file,
      mode,
      dispatchable: !disabled && !hidden && (mode === "subagent" || mode === "all"),
      description: fm["description"] ?? "",
      shadowed_by: null,
    });
  }
  return out;
}

async function inlineAgents(projectDir: string, global: boolean): Promise<AgentInfo[]> {
  const path = global
    ? join(homeDir(), ".config", "opencode", "opencode.json")
    : join(resolve(projectDir), "opencode.json");
  if (!existsSync(path)) return [];
  const parsed = parseJsonUnknown(await readFile(path, "utf8"));
  if (!parsed.ok || !isRecord(parsed.value) || !isRecord(parsed.value["agents"])) return [];
  return Object.entries(parsed.value["agents"]).map(([id, raw]) => {
    const entry = isRecord(raw) ? raw : {};
    const mode = entry["mode"] === "subagent" || entry["mode"] === "all" ? entry["mode"] : "primary";
    return {
      id,
      source: "opencode-inline" as const,
      scope: global ? ("global" as const) : ("project" as const),
      path,
      mode,
      dispatchable: mode === "subagent" || mode === "all",
      description: typeof entry["description"] === "string" ? entry["description"] : "",
      shadowed_by: null,
    };
  });
}

export async function collectAgents(projectDir: string, packageRoot: string): Promise<AgentInfo[]> {
  const byId = new Map<string, AgentInfo>();
  const put = (agent: AgentInfo): void => {
    const previous = byId.get(agent.id);
    if (previous && previous.scope === "project" && agent.scope !== "project") {
      byId.set(agent.id, { ...previous, shadowed_by: agent.source });
      return;
    }
    byId.set(agent.id, previous && agent.scope === "project"
      ? { ...agent, shadowed_by: previous.source }
      : agent);
  };
  for (const agent of BUILTINS) put(agent);
  for (const agent of await fromDir(join(packageRoot, "library", "agents"), "library", "global")) put(agent);
  for (const agent of await fromDir(join(homeDir(), ".config", "opencode", "agents"), "opencode-global", "global")) put(agent);
  for (const agent of await fromDir(join(resolve(projectDir), ".opencode", "agents"), "opencode-project", "project")) put(agent);
  for (const agent of await inlineAgents(projectDir, true)) put(agent);
  for (const agent of await inlineAgents(projectDir, false)) put(agent);
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

export async function writeInventory(projectDir: string, packageRoot: string): Promise<{ path: string; agents: AgentInfo[] }> {
  const agents = await collectAgents(projectDir, packageRoot);
  const path = join(resolve(projectDir), ".junamis", "agents-inventory.json");
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify({ schema_version: 1, agents }, null, 2)}\n`, "utf8");
  return { path, agents };
}

export function checkAgents(agents: readonly AgentInfo[]): string[] {
  const errors: string[] = [];
  const seen = new Map<string, AgentInfo>();
  for (const agent of agents) {
    const previous = seen.get(agent.id);
    if (previous && previous.scope === agent.scope) errors.push(`duplicate agent id ${agent.id}`);
    seen.set(agent.id, agent);
  }
  return errors;
}

export async function routingFor(projectDir: string): Promise<Record<string, string>> {
  const files = [
    join(homeDir(), ".config", "junamis", "skills", "agents.json"),
    join(resolve(projectDir), ".junamis", "agents.json"),
  ];
  const routing: Record<string, string> = {};
  for (const path of files) {
    if (!existsSync(path)) continue;
    const parsed = parseJsonUnknown(await readFile(path, "utf8"));
    if (parsed.ok && isRecord(parsed.value) && isRecord(parsed.value["routing"])) {
      for (const [key, value] of Object.entries(parsed.value["routing"])) {
        if (typeof value === "string") routing[key] = value;
      }
    }
  }
  return routing;
}

export function explainAgent(agents: readonly AgentInfo[], routing: Readonly<Record<string, string>>, capability: string): { preferred: AgentInfo | null; alternatives: AgentInfo[] } {
  const routed = routing[capability];
  const preferred = routed ? agents.find((agent) => agent.id === routed && agent.dispatchable) ?? null : null;
  const alternatives = agents.filter((agent) => agent.dispatchable && agent.id !== preferred?.id);
  return { preferred, alternatives };
}

export { basename };
