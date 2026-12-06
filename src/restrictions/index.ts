// Per-agent permission restrictions. Project scope wins over global scope.
//
// The file is a source document. OpenCode does not read it directly; `apply`
// compiles it into the `agents.<id>.permissions` arrays of opencode.json.

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { homeDir } from "../paths.js";
import { isRecord, parseJsonUnknown } from "../types/guards.js";

export type RestrictionEffect = "allow" | "ask" | "deny";

export interface RestrictionRule {
  readonly action: string;
  readonly resource: string;
  readonly effect: RestrictionEffect;
}

export interface AgentRestriction {
  readonly inherit: "replace" | "global";
  readonly permissions: readonly RestrictionRule[];
}

export interface RestrictionsFile {
  readonly schema_version: 1;
  readonly agents: Readonly<Record<string, AgentRestriction>>;
}

export interface RestrictionsState {
  readonly schema_version: 1;
  readonly restrictions_sha256: string;
  readonly config_sha256: string;
  readonly applied_at: string;
  readonly scope: "project" | "global";
}

export const PROJECT_RESTRICTIONS = "opencode.restrictions.json";
export const GLOBAL_RESTRICTIONS = join(homeDir(), ".config", "opencode", "opencode.restrictions.json");
export const STATE_PATH = join(".junamis", "restrictions-state.json");
export const AUDIT_PATH = join(".junamis", "audit", "restrictions.ndjson");

export const MANDATORY_GLOBAL_CONFIG = "~/.config/opencode/opencode.json";

const sha256 = (value: string): string => createHash("sha256").update(value).digest("hex");

function fail(path: string, message: string): never {
  throw new Error(`${path}: ${message}`);
}

function validateRule(path: string, value: unknown, index: number): RestrictionRule {
  if (!isRecord(value)) fail(path, `permissions[${index}] must be an object`);
  const action = value["action"];
  const resource = value["resource"];
  const effect = value["effect"];
  if (typeof action !== "string" || action.length === 0) fail(path, `permissions[${index}].action must be a non-empty string`);
  if (typeof resource !== "string" || resource.length === 0) fail(path, `permissions[${index}].resource must be a non-empty string`);
  if (effect !== "allow" && effect !== "ask" && effect !== "deny") {
    fail(path, `permissions[${index}].effect must be allow, ask, or deny`);
  }
  return { action, resource, effect };
}

export function validateRestrictions(path: string, input: unknown): RestrictionsFile {
  if (!isRecord(input)) fail(path, "expected a JSON object");
  const schema = input["schema_version"];
  if (schema !== 1) fail(path, "schema_version must be 1");
  const rawAgents = input["agents"];
  if (!isRecord(rawAgents)) fail(path, "agents must be an object");
  const agents: Record<string, AgentRestriction> = {};
  for (const [name, raw] of Object.entries(rawAgents)) {
    if (!isRecord(raw)) fail(path, `agents.${name} must be an object`);
    for (const key of Object.keys(raw)) {
      if (key !== "permissions" && key !== "inherit") fail(path, `agents.${name}: unknown key "${key}"`);
    }
    const inherit = raw["inherit"] ?? "replace";
    if (inherit !== "replace" && inherit !== "global") {
      fail(path, `agents.${name}.inherit must be replace or global`);
    }
    const rawPermissions = raw["permissions"] ?? [];
    if (!Array.isArray(rawPermissions)) fail(path, `agents.${name}.permissions must be an array`);
    const permissions = rawPermissions.map((rule, index) => validateRule(path, rule, index));
    agents[name] = { inherit, permissions };
  }
  return { schema_version: 1, agents };
}

export async function readRestrictions(path: string): Promise<RestrictionsFile | null> {
  if (!existsSync(path)) return null;
  const parsed = parseJsonUnknown(await readFile(path, "utf8"));
  if (!parsed.ok) fail(path, `invalid JSON: ${parsed.error.message}`);
  return validateRestrictions(path, parsed.value);
}

export interface EffectiveRestrictions {
  readonly agents: Readonly<Record<string, readonly RestrictionRule[]>>;
  readonly sources: Readonly<Record<string, string>>;
}

/** Global is loaded first; a project entry replaces it unless inherit is global. */
export function mergeRestrictions(
  global: RestrictionsFile | null,
  project: RestrictionsFile | null,
): EffectiveRestrictions {
  const names = new Set<string>([...Object.keys(global?.agents ?? {}), ...Object.keys(project?.agents ?? {})]);
  const agents: Record<string, readonly RestrictionRule[]> = {};
  const sources: Record<string, string> = {};
  for (const name of names) {
    const g = global?.agents[name];
    const p = project?.agents[name];
    if (!p) {
      if (g) {
        agents[name] = g.permissions;
        sources[name] = "global";
      }
      continue;
    }
    if (p.inherit === "global" && g) {
      agents[name] = [...g.permissions, ...p.permissions];
      sources[name] = "global+project";
    } else {
      agents[name] = p.permissions;
      sources[name] = "project";
    }
  }
  return { agents, sources };
}

export interface MandatoryOptions {
  readonly project?: boolean;
}

/** Rules that no user restriction may weaken. They are appended last. */
export function mandatoryRules(agent: string, options: MandatoryOptions = {}): RestrictionRule[] {
  const project = options.project !== false;
  if (agent === "orchestrator") {
    return [
      { action: "edit", resource: "*", effect: "deny" },
      { action: "edit", resource: ".orchestrator/**", effect: "allow" },
      { action: "edit", resource: ".junamis/**", effect: "allow" },
      ...(project ? [
        { action: "edit", resource: "opencode.json", effect: "ask" as const },
        { action: "edit", resource: "opencode.jsonc", effect: "ask" as const },
        { action: "edit", resource: ".opencode/opencode.json", effect: "ask" as const },
        { action: "edit", resource: ".opencode/opencode.jsonc", effect: "ask" as const },
        { action: "edit", resource: PROJECT_RESTRICTIONS, effect: "ask" as const },
      ] : []),
      { action: "edit", resource: MANDATORY_GLOBAL_CONFIG, effect: "deny" },
      { action: "edit", resource: "~/.config/opencode/opencode.jsonc", effect: "deny" },
      { action: "edit", resource: "~/.config/opencode/opencode.restrictions.json", effect: "deny" },
    ];
  }
  return [
    { action: "edit", resource: ".orchestrator/**", effect: "deny" },
    { action: "edit", resource: ".junamis/**", effect: "deny" },
    { action: "edit", resource: "opencode.json", effect: "deny" },
    { action: "edit", resource: "opencode.jsonc", effect: "deny" },
    { action: "edit", resource: ".opencode/opencode.json", effect: "deny" },
    { action: "edit", resource: ".opencode/opencode.jsonc", effect: "deny" },
    { action: "edit", resource: PROJECT_RESTRICTIONS, effect: "deny" },
    { action: "edit", resource: MANDATORY_GLOBAL_CONFIG, effect: "deny" },
    { action: "edit", resource: "~/.config/opencode/opencode.jsonc", effect: "deny" },
    { action: "edit", resource: "~/.config/opencode/opencode.restrictions.json", effect: "deny" },
  ];
}

export function compiledRules(
  agent: string,
  effective: EffectiveRestrictions,
  options: MandatoryOptions = {},
): RestrictionRule[] {
  return [...(effective.agents[agent] ?? []), ...mandatoryRules(agent, options)];
}

export interface RestrictionTarget {
  readonly path: string;
  readonly scope: "project" | "global";
}

export function targetFor(scope: "project" | "global", projectDir: string): RestrictionTarget {
  return {
    path: scope === "project"
      ? join(resolve(projectDir), "opencode.json")
      : join(homeDir(), ".config", "opencode", "opencode.json"),
    scope,
  };
}

export function restrictionsPath(scope: "project" | "global", projectDir: string): string {
  return scope === "project"
    ? join(resolve(projectDir), PROJECT_RESTRICTIONS)
    : GLOBAL_RESTRICTIONS;
}

export interface ApplyResult {
  readonly status: "written" | "unchanged" | "invalid" | "would-write";
  readonly path: string;
  readonly changed: readonly string[];
  readonly restrictionsSha256: string;
  readonly configSha256: string;
}

export function applyRestrictionsToConfig(
  config: Record<string, unknown>,
  effective: EffectiveRestrictions,
  scope: "project" | "global",
): { config: Record<string, unknown>; changed: string[] } {
  const next: Record<string, unknown> = { ...config };
  const agents = isRecord(next["agents"]) ? { ...next["agents"] } : {};
  const names = new Set<string>([...Object.keys(agents), ...Object.keys(effective.agents)]);
  const changed: string[] = [];
  for (const name of names) {
    const existing = isRecord(agents[name]) ? { ...(agents[name] as Record<string, unknown>) } : {};
    const user: RestrictionRule[] = effective.agents[name]
      ? [...effective.agents[name]]
      : Array.isArray(existing["permissions"])
        ? (existing["permissions"] as unknown[]).filter(isRecord).map((rule) => ({
          action: typeof rule["action"] === "string" ? rule["action"] : "",
          resource: typeof rule["resource"] === "string" ? rule["resource"] : "",
          effect: (rule["effect"] === "allow" || rule["effect"] === "ask" || rule["effect"] === "deny")
            ? rule["effect"]
            : "deny",
        }))
        : [];
    const nextRules = [...user, ...mandatoryRules(name, { project: scope === "project" })];
    if (JSON.stringify(nextRules) !== JSON.stringify(existing["permissions"])) changed.push(name);
    existing["permissions"] = nextRules;
    agents[name] = existing;
  }
  next["agents"] = agents;
  return { config: next, changed };
}

export async function applyRestrictions(options: {
  readonly projectDir: string;
  readonly scope: "project" | "global";
  readonly dryRun?: boolean;
  readonly allowDangerous?: boolean;
}): Promise<ApplyResult> {
  const { projectDir, scope, dryRun = false, allowDangerous = false } = options;
  const globalPath = GLOBAL_RESTRICTIONS;
  const projectPath = join(resolve(projectDir), PROJECT_RESTRICTIONS);
  const global = await readRestrictions(globalPath);
  const project = scope === "project" ? await readRestrictions(projectPath) : null;
  const effective = mergeRestrictions(global, project);
  const dangerous = Object.values(effective.agents).flat().filter((rule) =>
    rule.effect === "allow" && (
      (rule.action === "read" && /(^|\/)\.env(\.|$)/.test(rule.resource)) ||
      rule.resource === "*" && rule.action === "shell" ||
      rule.resource === "*" && rule.action === "webfetch"
    ));
  if (dangerous.length > 0 && !allowDangerous) {
    throw new Error(
      `refusing ${dangerous.length} dangerous grant(s) without --allow-dangerous: ` +
      dangerous.map((rule) => `${rule.action} ${rule.resource} allow`).join(", "),
    );
  }

  const target = targetFor(scope, projectDir);
  if (!existsSync(target.path)) return { status: "invalid", path: target.path, changed: [], restrictionsSha256: "", configSha256: "" };
  const raw = await readFile(target.path, "utf8");
  const parsed = parseJsonUnknown(raw);
  if (!parsed.ok || !isRecord(parsed.value)) {
    return { status: "invalid", path: target.path, changed: [], restrictionsSha256: "", configSha256: "" };
  }
  const { config, changed } = applyRestrictionsToConfig(parsed.value, effective, scope);
  const restrictionsSha = sha256(JSON.stringify({ global, project }));
  const configSha = sha256(JSON.stringify(config));
  if (changed.length === 0) {
    return { status: "unchanged", path: target.path, changed, restrictionsSha256: restrictionsSha, configSha256: configSha };
  }
  if (dryRun) {
    return { status: "would-write", path: target.path, changed, restrictionsSha256: restrictionsSha, configSha256: configSha };
  }
  await writeFile(`${target.path}.bak`, raw, "utf8");
  await writeFile(target.path, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  const state: RestrictionsState = {
    schema_version: 1,
    restrictions_sha256: restrictionsSha,
    config_sha256: configSha,
    applied_at: new Date().toISOString(),
    scope,
  };
  const statePath = join(resolve(projectDir), STATE_PATH);
  await mkdir(dirname(statePath), { recursive: true });
  await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  const auditPath = join(resolve(projectDir), AUDIT_PATH);
  await mkdir(dirname(auditPath), { recursive: true });
  const line = JSON.stringify({
    at: state.applied_at,
    scope,
    changed_agents: changed,
    restrictions_sha256: restrictionsSha,
    config_sha256: configSha,
    approved: true,
  });
  await writeFile(auditPath, `${line}\n`, { flag: "a" });
  return { status: "written", path: target.path, changed, restrictionsSha256: restrictionsSha, configSha256: configSha };
}

function globToRegExp(pattern: string): RegExp {
  let source = "";
  for (const character of pattern) {
    if (character === "*") source += ".*";
    else if (character === "?") source += ".";
    else source += character.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
  }
  return new RegExp(`^${source}$`);
}

export interface ExplainResult {
  readonly effect: RestrictionEffect | null;
  readonly rule: RestrictionRule | null;
  readonly source: string;
}

export function explain(
  config: Record<string, unknown>,
  effective: EffectiveRestrictions,
  agent: string,
  action: string,
  resource: string,
): ExplainResult {
  const top = Array.isArray(config["permissions"]) ? config["permissions"] : [];
  const agentRules = compiledRules(agent, effective);
  let winning: RestrictionRule | null = null;
  let source = "no matching rule";
  const consider = (rule: unknown, origin: string): void => {
    if (!isRecord(rule)) return;
    const a = rule["action"];
    const r = rule["resource"];
    const e = rule["effect"];
    if (typeof a !== "string" || typeof r !== "string" || (e !== "allow" && e !== "ask" && e !== "deny")) return;
    if (a !== action && a !== "*") return;
    if (!globToRegExp(r).test(resource)) return;
    winning = { action: a, resource: r, effect: e };
    source = origin;
  };
  top.forEach((rule, index) => consider(rule, `opencode.json permissions[${index}]`));
  agentRules.forEach((rule, index) => consider(rule, `${effective.sources[agent] ?? "mandatory"} agent rule[${index}]`));
  const result = winning as RestrictionRule | null;
  return { effect: result?.effect ?? null, rule: result, source };
}

export async function restrictionsCheck(projectDir: string): Promise<{ ok: boolean; reason: string }> {
  const statePath = join(resolve(projectDir), STATE_PATH);
  if (!existsSync(statePath)) return { ok: false, reason: `missing ${STATE_PATH}` };
  const state = parseJsonUnknown(await readFile(statePath, "utf8"));
  if (!state.ok || !isRecord(state.value)) return { ok: false, reason: `invalid ${STATE_PATH}` };
  const configPath = join(resolve(projectDir), "opencode.json");
  if (!existsSync(configPath)) return { ok: false, reason: "missing opencode.json" };
  const config = parseJsonUnknown(await readFile(configPath, "utf8"));
  if (!config.ok || !isRecord(config.value)) return { ok: false, reason: "invalid opencode.json" };
  const actual = sha256(JSON.stringify(config.value));
  if (actual !== state.value["config_sha256"]) return { ok: false, reason: "opencode.json changed since the last apply" };
  return { ok: true, reason: "restrictions match the compiled config" };
}
