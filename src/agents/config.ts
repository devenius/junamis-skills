// Loads the optional agent settings: package defaults, then the global file,
// then the project file. The merged map is what the installer renders and what
// the state engine uses to validate a plan owner.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { agentSettingsPath } from "../paths.js";
import { isRecord, parseJsonUnknown } from "../types/guards.js";
import type {
  AgentSetting,
  AgentSettingsFile,
  AgentSettingsFileRef,
  AgentSettingsSource,
  EffectiveAgent,
  LoadedAgentSettings,
} from "../types/index.js";
import { parseAgent, parseInlineList } from "./frontmatter.js";
import { readAgentDefaults } from "./defaults.js";

type ModelValue = string | Readonly<Record<string, string>>;

const MODEL_RE = /^[^/#\s]+\/[^#\s]+$/;
const FILE_KEYS = new Set(["schema_version", "agents", "routing"]);
const AGENT_KEYS = new Set([
  "model",
  "fallback_models",
  "enabled",
  "extends",
  "source",
  "description",
  "skills",
]);

const sha256 = (value: string | Buffer): string => createHash("sha256").update(value).digest("hex");

function fail(path: string, message: string): never {
  throw new Error(`${path}: ${message}`);
}

function stringArray(path: string, key: string, value: unknown): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || item.length === 0)) {
    fail(path, `${key} must be an array of non-empty strings`);
  }
  return [...(value as string[])];
}

function stringValue(path: string, key: string, value: unknown): string {
  if (typeof value !== "string" || value.length === 0) fail(path, `${key} must be a non-empty string`);
  return value;
}

function modelValue(path: string, value: unknown): ModelValue {
  if (typeof value === "string") {
    if (value.length === 0) fail(path, "model must be a non-empty string");
    return value;
  }
  if (!isRecord(value)) fail(path, "model must be a string or an object of target → model");
  const out: Record<string, string> = {};
  for (const [target, model] of Object.entries(value)) {
    out[target] = stringValue(path, `model.${target}`, model);
  }
  return out;
}

/** Validates one settings file and returns it normalized. */
export function validateAgentSettings(path: string, input: unknown): AgentSettingsFile {
  if (!isRecord(input)) fail(path, "expected a JSON object");
  for (const key of Object.keys(input)) {
    if (!FILE_KEYS.has(key)) fail(path, `unknown key "${key}"`);
  }
  const schema = input["schema_version"];
  if (schema !== undefined && schema !== 1) fail(path, `unsupported schema_version ${String(schema)}`);
  const agents: Record<string, AgentSetting> = {};
  const rawAgents = input["agents"];
  if (rawAgents !== undefined) {
    if (!isRecord(rawAgents)) fail(path, "agents must be an object");
    for (const [name, raw] of Object.entries(rawAgents)) {
      if (!isRecord(raw)) fail(path, `agents.${name} must be an object`);
      for (const key of Object.keys(raw)) {
        if (!AGENT_KEYS.has(key)) fail(path, `agents.${name}: unknown key "${key}"`);
      }
      const setting: {
        model?: ModelValue;
        fallback_models?: string[];
        enabled?: boolean;
        extends?: string;
        source?: string;
        description?: string;
        skills?: string[];
      } = {};
      if (raw["model"] !== undefined) setting.model = modelValue(path, raw["model"]);
      if (raw["fallback_models"] !== undefined) {
        setting.fallback_models = stringArray(path, `agents.${name}.fallback_models`, raw["fallback_models"]);
      }
      if (raw["enabled"] !== undefined) {
        if (typeof raw["enabled"] !== "boolean") fail(path, `agents.${name}.enabled must be true or false`);
        setting.enabled = raw["enabled"];
      }
      if (raw["extends"] !== undefined) setting.extends = stringValue(path, `agents.${name}.extends`, raw["extends"]);
      if (raw["source"] !== undefined) setting.source = stringValue(path, `agents.${name}.source`, raw["source"]);
      if (raw["description"] !== undefined) {
        setting.description = stringValue(path, `agents.${name}.description`, raw["description"]);
      }
      if (raw["skills"] !== undefined) setting.skills = stringArray(path, `agents.${name}.skills`, raw["skills"]);
      agents[name] = setting;
    }
  }
  const routing: Record<string, string> = {};
  const rawRouting = input["routing"];
  if (rawRouting !== undefined) {
    if (!isRecord(rawRouting)) fail(path, "routing must be an object");
    for (const [key, value] of Object.entries(rawRouting)) {
      if (key.length === 0) fail(path, "routing keys must be non-empty");
      routing[key] = stringValue(path, `routing.${key}`, value);
    }
  }
  return { ...(schema === undefined ? {} : { schema_version: 1 }), agents, routing };
}

async function readSettings(path: string): Promise<AgentSettingsFile | null> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  const parsed = parseJsonUnknown(text);
  if (!parsed.ok) fail(path, `invalid JSON: ${parsed.error.message}`);
  return validateAgentSettings(path, parsed.value);
}

function mergeModel(current: ModelValue | null, next: ModelValue | undefined): ModelValue | null {
  if (next === undefined) return current;
  if (current === null || typeof current === "string" || typeof next === "string") {
    return next;
  }
  return { ...current, ...next };
}

export function resolveModelForTarget(model: ModelValue | null, targetId: string): string | null {
  if (model === null) return null;
  // A plain string is an OpenCode model. Other targets have their own model
  // vocabularies, so they require the object form explicitly.
  if (typeof model === "string") return targetId === "opencode" ? model : null;
  return model[targetId] ?? null;
}

interface MergedEntry {
  readonly setting: AgentSetting;
  /** Directory the `source` and `extends` paths are relative to. */
  readonly baseDir: string;
  readonly source: AgentSettingsSource;
  readonly keyDir: Readonly<Record<string, string>>;
}

export interface LoadAgentSettingsOptions {
  readonly packageRoot: string;
  readonly projectDir?: string;
  /** When false, only the package defaults are used (deterministic tests). */
  readonly includeUserFiles?: boolean;
}

/** Loads and merges defaults, the global file, and the project file. */
export async function loadAgentSettings({
  packageRoot,
  projectDir = process.cwd(),
  includeUserFiles = true,
}: LoadAgentSettingsOptions): Promise<LoadedAgentSettings> {
  const defaults = await readAgentDefaults(join(packageRoot, "library"));
  const layers: Array<{ path: string; baseDir: string; source: AgentSettingsSource; file: AgentSettingsFile }> = [];
  const files: AgentSettingsFileRef[] = [];
  if (includeUserFiles) {
    for (const scope of ["global", "project"] as const) {
      const path = agentSettingsPath(scope, projectDir);
      const file = await readSettings(path);
      if (file === null) continue;
      const raw = await readFile(path);
      files.push({ path, sha256: sha256(raw) });
      layers.push({ path, baseDir: dirname(path), source: scope, file });
    }
  }

  const merged = new Map<string, MergedEntry>();
  const routing: Record<string, string> = {};
  for (const layer of layers) {
    for (const [name, setting] of Object.entries(layer.file.agents ?? {})) {
      const previous = merged.get(name);
      const keyDir: Record<string, string> = { ...(previous?.keyDir ?? {}) };
      for (const key of Object.keys(setting)) keyDir[key] = layer.baseDir;
      merged.set(name, {
        setting: { ...(previous?.setting ?? {}), ...setting },
        baseDir: layer.baseDir,
        source: layer.source,
        keyDir,
      });
    }
    Object.assign(routing, layer.file.routing ?? {});
  }

  const names = new Set<string>([...defaults.keys(), ...merged.keys()]);
  const effective: Record<string, EffectiveAgent> = {};
  const memo = new Map<string, EffectiveAgent>();
  const building = new Set<string>();

  const build = (name: string): EffectiveAgent => {
    const cached = memo.get(name);
    if (cached) return cached;
    if (building.has(name)) throw new Error(`agent settings: circular extends at "${name}"`);
    building.add(name);
    const entry = merged.get(name);
    const def = defaults.get(name);
    const setting = entry?.setting ?? {};

    if (name === "orchestrator" && setting.enabled === false) {
      throw new Error("agent settings: orchestrator cannot be disabled");
    }
    if (name === "orchestrator" && (setting.source !== undefined || setting.extends !== undefined)) {
      throw new Error("agent settings: orchestrator cannot be replaced or extended");
    }

    let base: {
      description: string;
      skills: readonly string[];
      model: ModelValue | null;
      fallback_models: readonly string[];
      text: string;
      builtin: boolean;
    };
    if (setting.source !== undefined) {
      const baseDir = entry?.keyDir["source"] ?? entry?.baseDir ?? projectDir;
      const sourcePath = isAbsolute(setting.source) ? setting.source : resolve(baseDir, setting.source);
      let text: string;
      try {
        text = readFileSync(sourcePath, "utf8");
      } catch (error) {
        throw new Error(`agent settings: cannot read source for "${name}" at ${sourcePath}: ${(error as Error).message}`);
      }
      const parsed = parseAgent(text, `${name}.md`);
      base = {
        description: parsed.fields["description"] ?? "",
        skills: parseInlineList(parsed.fields["skills"]),
        model: parsed.fields["model"] ?? null,
        fallback_models: parseInlineList(parsed.fields["fallback_models"]),
        text,
        builtin: false,
      };
    } else if (setting.extends !== undefined) {
      if (!defaults.has(setting.extends) && !merged.has(setting.extends)) {
        throw new Error(`agent settings: "${name}" extends unknown agent "${setting.extends}"`);
      }
      const parent = build(setting.extends);
      base = {
        description: parent.description,
        skills: parent.skills,
        model: parent.model,
        fallback_models: parent.fallback_models,
        text: parent.text,
        builtin: false,
      };
    } else if (def !== undefined) {
      base = {
        description: def.description,
        skills: def.skills,
        model: def.model,
        fallback_models: def.fallback_models,
        text: def.text,
        builtin: true,
      };
    } else {
      throw new Error(`agent settings: agent "${name}" has no body; add source or extends`);
    }

    const description = setting.description ?? base.description;
    if (description.length === 0) throw new Error(`agent settings: agent "${name}" has no description`);
    const model = mergeModel(base.model, setting.model);
    const result: EffectiveAgent = {
      name,
      enabled: setting.enabled ?? true,
      description,
      skills: setting.skills ?? base.skills,
      model,
      fallback_models: setting.fallback_models ?? base.fallback_models,
      source: entry?.source ?? "default",
      text: base.text,
      builtin: base.builtin && entry === undefined,
    };
    building.delete(name);
    memo.set(name, result);
    effective[name] = result;
    return result;
  };

  for (const name of [...names].sort()) build(name);

  for (const [key, owner] of Object.entries(routing)) {
    const agent = effective[owner];
    if (!agent) throw new Error(`agent settings: routing "${key}" names unknown agent "${owner}"`);
    if (!agent.enabled) throw new Error(`agent settings: routing "${key}" names disabled agent "${owner}"`);
  }

  for (const agent of Object.values(effective)) {
    const model = resolveModelForTarget(agent.model, "opencode");
    if (model !== null && !MODEL_RE.test(model)) {
      throw new Error(
        `agent settings: ${agent.name} model "${model}" must be provider/model for OpenCode ` +
          `(use the object form {"opencode": "...", "claude": "..."} for target-specific models)`,
      );
    }
  }

  const canonical = {
    agents: Object.values(effective)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((agent) => ({
        name: agent.name,
        enabled: agent.enabled,
        description: agent.description,
        skills: [...agent.skills].sort(),
        model: agent.model,
        fallback_models: [...agent.fallback_models],
        source: agent.source,
        builtin: agent.builtin,
        text: sha256(agent.text),
      })),
    routing: Object.entries(routing).sort(([a], [b]) => a.localeCompare(b)),
  };

  return { effective, routing, files, fingerprint: sha256(JSON.stringify(canonical)) };
}

/** Reads one agent from the effective map, or throws. */
export function requireAgent(settings: LoadedAgentSettings, name: string): EffectiveAgent {
  const agent = settings.effective[name];
  if (!agent) throw new Error(`agent settings: unknown agent "${name}"`);
  return agent;
}
