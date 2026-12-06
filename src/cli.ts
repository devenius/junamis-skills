import { existsSync, lstatSync, readlinkSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { createColors, colorsEnabled, type Colors } from "./color.js";
import { PACKAGE_ROOT, GUIDE_NAME, MARKER_PATH, writeGuide } from "./guide.js";
import { getTarget, targets } from "./targets/index.js";
import { installExternal, supportsExternalInstall, validateAgent, validateInstaller } from "./external.js";
import { planLibraryInstall, applyLibraryInstall, manifestPath } from "./library-install.js";
import { loadAgentSettings, resolveModelForTarget } from "./agents/config.js";
import { planPermissions } from "./agents/plan-permissions.js";
import { disableSandbox, enableSandbox, sandboxState } from "./sandbox.js";
import { configRoot, homeDir, legacyConfigParent } from "./paths.js";
import {
  applyRestrictions,
  explain as explainRestriction,
  mergeRestrictions,
  readRestrictions,
  restrictionsCheck,
  restrictionsPath,
  targetFor,
} from "./restrictions/index.js";
import { backfillRecords, checkRecords, newRecord, writeIndex, RECORD_KINDS } from "./records/index.js";
import { checkAgents, collectAgents, explainAgent, routingFor, writeInventory } from "./agents/inventory.js";
import { isOneOf, isRecord, parseJsonUnknown } from "./types/guards.js";
import type {
  ExternalInstallResult,
  GuideMarker,
  GuideResult,
  InstallScope,
  LibraryInstallResult,
  LibraryPlan,
  LoadedAgentSettings,
  ScopeSelection,
  StatusLocation,
} from "./types/index.js";

const HELP = `junamis-skills

Usage:
  junamis-skills init [--agent opencode|claude|cursor|windsurf|cline] [--scope global|project] [--dir <path>] [--force] [--dry-run]
                     [--write-agent-config] [--sync-agents]
      Install everything this package provides:
        1. write ${GUIDE_NAME} into the project;
        2. write or merge opencode.json (always for project scope; global for OpenCode);
        3. install the library skills, canonical agents, links, and shared docs;
        4. install every pinned external skill from skills-lock.json for OpenCode and Claude Code.
      Existing config or library files are merged; use --force for a clean replace.
      --dry-run prints the plan without writing or using the network.
      --write-agent-config writes agents.json once when you have none.
      --sync-agents rewrites only the managed agents block of an existing opencode.json.

  junamis-skills status [--dir <path>] [--scope global|project|all] [--agents]
      Report the guide, marker, per-target internal/external skill counts, canonical
      agents and link state, legacy leftovers, library manifests, opencode.json
      validity, external skill coverage, and the SECURITY.md scan record. Exits 1
      when a required piece is missing or a detected target's manifest or config is
      invalid. Default scope: global (matching init).

  junamis-skills sandbox enable|status|disable [--dir <path>] [--adopt] [--force] [--dry-run]
      Enable an unrestricted, disposable profile in <path>: writes
      .junamis/sandbox.json, .junamis/SANDBOX-RULES.md, and opencode.json, then
      installs the library project-scope. Refuses a non-empty directory without
      --adopt, and never writes the global OpenCode config.

  junamis-skills restrictions apply|show|explain|check [--dir <path>] [--scope global] [--dry-run] [--allow-dangerous]
      Compile project/global per-agent rules into opencode.json.

  junamis-skills records index|check|backfill|new [--dir <path>] [--kind <kind>] [--title <title>]
      Maintain docs/records/ and its generated INDEX.md.

  junamis-skills agents list|explain|check [--dir <path>] [--json] [--capability <name>]
      Discover library, OpenCode built-in, global/project, and inline agents.

  junamis-skills help

  --dir          project directory (default: current directory)
  --force        overwrite the guide, opencode.json, or edited library files
  --dry-run      print the install plan without writing anything
  --agent        opencode (default), claude, cursor, windsurf, or cline
  --scope        global or project for init; global, project, or all for status
  --write-agent-config  write agents.json from the shipped example when absent
  --sync-agents  rewrite only the agents block of an existing opencode.json
  --agents       print the effective agent settings in status
  --adopt        mark a non-empty directory as a sandbox
`;

const INSTALL_SCOPES = ["global", "project"] as const;
const ALL_SCOPES = ["global", "project", "all"] as const;
const INIT_AGENTS = targets.map((target) => target.id);

export interface CliArgs {
  readonly command: string;
  readonly subcommand: string | null;
  readonly force: boolean;
  readonly dryRun: boolean;
  readonly dir: string;
  readonly agent: string;
  readonly scope: string | null;
  readonly writeAgentConfig: boolean;
  readonly syncAgents: boolean;
  readonly showAgents: boolean;
  readonly adopt: boolean;
  readonly json: boolean;
  readonly allowDangerous: boolean;
  readonly action: string | null;
  readonly resource: string | null;
  readonly capability: string | null;
  readonly kind: string | null;
  readonly title: string | null;
}

const SUBCOMMANDS = new Set(["sandbox", "restrictions", "records", "agents"]);

function parseArgs(argv: readonly string[]): CliArgs {
  const command = argv[0] ?? "help";
  const hasSubcommand = SUBCOMMANDS.has(command);
  const args: {
    command: string;
    subcommand: string | null;
    force: boolean;
    dryRun: boolean;
    dir: string;
    agent: string;
    scope: string | null;
    writeAgentConfig: boolean;
    syncAgents: boolean;
    showAgents: boolean;
    adopt: boolean;
    json: boolean;
    allowDangerous: boolean;
    action: string | null;
    resource: string | null;
    capability: string | null;
    kind: string | null;
    title: string | null;
  } = {
    command,
    subcommand: hasSubcommand ? (argv[1] ?? "status") : null,
    force: false,
    dryRun: false,
    dir: process.cwd(),
    agent: "opencode",
    scope: null,
    writeAgentConfig: false,
    syncAgents: false,
    showAgents: false,
    adopt: false,
    json: false,
    allowDangerous: false,
    action: null,
    resource: null,
    capability: null,
    kind: null,
    title: null,
  };
  for (let i = hasSubcommand ? 2 : 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--force") args.force = true;
    else if (a === "--dry-run") args.dryRun = true;
    else if (a === "--write-agent-config") args.writeAgentConfig = true;
    else if (a === "--sync-agents") args.syncAgents = true;
    else if (a === "--agents") args.showAgents = true;
    else if (a === "--adopt") args.adopt = true;
    else if (a === "--json") args.json = true;
    else if (a === "--allow-dangerous") args.allowDangerous = true;
    else if (a === "--dir") args.dir = resolve(requireValue(argv, ++i, a));
    else if (a === "--agent") args.agent = requireValue(argv, ++i, a);
    else if (a === "--scope") args.scope = requireValue(argv, ++i, a);
    else if (a === "--action") args.action = requireValue(argv, ++i, a);
    else if (a === "--resource") args.resource = requireValue(argv, ++i, a);
    else if (a === "--capability") args.capability = requireValue(argv, ++i, a);
    else if (a === "--kind") args.kind = requireValue(argv, ++i, a);
    else if (a === "--title") args.title = requireValue(argv, ++i, a);
    else throw new Error(`unknown option: ${String(a)}`);
  }
  return args;
}

function requireValue(argv: readonly string[], i: number, flag: string): string {
  const v = argv[i];
  if (v === undefined || v.startsWith("--")) throw new Error(`${flag} needs a value`);
  return v;
}

async function countSkills(dir: string): Promise<number | null> {
  if (!existsSync(dir)) return null;
  const entries = await readdir(dir, { withFileTypes: true });
  return entries.filter((e) => e.isDirectory()).length;
}

async function packageVersion(): Promise<string> {
  const parsed = parseJsonUnknown(await readFile(join(PACKAGE_ROOT, "package.json"), "utf8"));
  if (!parsed.ok) throw new Error(`cannot read package.json: ${parsed.error.message}`);
  const version = isRecord(parsed.value) ? parsed.value["version"] : undefined;
  if (typeof version !== "string") {
    throw new Error("package.json has no version");
  }
  return version;
}

async function lockSkillNames(): Promise<string[]> {
  const parsed = parseJsonUnknown(await readFile(join(PACKAGE_ROOT, "skills-lock.json"), "utf8"));
  if (!parsed.ok) throw new Error(`cannot read skills-lock.json: ${parsed.error.message}`);
  const skills = isRecord(parsed.value) ? parsed.value["skills"] : undefined;
  if (!isRecord(skills)) return [];
  return Object.keys(skills).sort();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

type JsonFileResult =
  | { readonly ok: true; readonly value: Record<string, unknown> }
  | { readonly ok: false; readonly error: string };

// Project files are untrusted. Return a diagnostic instead of throwing so
// status can report the problem and keep checking other paths.
async function readJsonObject(path: string): Promise<JsonFileResult> {
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (error) {
    return { ok: false, error: `cannot read file: ${error instanceof Error ? error.message : String(error)}` };
  }
  const parsed = parseJsonUnknown(raw);
  if (!parsed.ok) return { ok: false, error: `invalid JSON: ${parsed.error.message}` };
  if (!isPlainObject(parsed.value)) return { ok: false, error: "expected a JSON object" };
  return { ok: true, value: parsed.value };
}

function describeLibraryManifest(value: Record<string, unknown>): string | null {
  const files = value["files"];
  if (!Array.isArray(files)) return "files must be an array";
  const bad = (files as unknown[]).find((entry) => !isPlainObject(entry) || typeof entry["path"] !== "string");
  if (bad !== undefined) return "every files entry needs a string path";
  return null;
}

function resolvedScope(scope: string | null | undefined, fallback: InstallScope): InstallScope {
  if (scope === null || scope === undefined) return fallback;
  if (!isOneOf(scope, INSTALL_SCOPES)) {
    throw new Error(`unknown scope "${scope}"; expected global or project`);
  }
  return scope;
}

export type ConfigStatus = "written" | "unchanged" | "kept" | "invalid" | "would-write" | "would-replace";

// Every agent is denied edits to the OpenCode configuration by default. The
// orchestrator may request a project-level edit; the global config stays denied
// for every agent, including the orchestrator.
export const PROJECT_CONFIG_EDIT_RESOURCES: readonly string[] = [
  "opencode.json",
  "opencode.jsonc",
  ".opencode/opencode.json",
  ".opencode/opencode.jsonc",
];
export const GLOBAL_CONFIG_EDIT_RESOURCES: readonly string[] = [
  "~/.config/opencode/opencode.json",
  "~/.config/opencode/opencode.jsonc",
];
const ALL_CONFIG_EDIT_RESOURCES: readonly string[] = [
  ...PROJECT_CONFIG_EDIT_RESOURCES,
  ...GLOBAL_CONFIG_EDIT_RESOURCES,
];

function agentMode(name: string): "primary" | "subagent" {
  return name === "orchestrator" ? "primary" : "subagent";
}

function editRules(resources: readonly string[], effect: "allow" | "ask" | "deny"): Array<Record<string, unknown>> {
  return resources.map((resource) => ({ action: "edit", resource, effect }));
}

function withoutConfigEditRules(value: unknown): unknown[] {
  const rules = Array.isArray(value) ? value : [];
  const managed = new Set(ALL_CONFIG_EDIT_RESOURCES);
  return rules.filter((rule) => !(isPlainObject(rule) && rule["action"] === "edit" && managed.has(String(rule["resource"]))));
}

/** Applies the managed agents block, preserving user model and fallback keys. */
export function applyManagedAgents(config: Record<string, unknown>, settings: LoadedAgentSettings): void {
  const existing = isPlainObject(config["agents"]) ? { ...config["agents"] } : {};
  const desired = buildAgentsBlock(settings);
  for (const [name, agent] of Object.entries(settings.effective)) {
    if (!agent.enabled && name in existing) delete existing[name];
  }
  for (const [name, desiredEntry] of Object.entries(desired)) {
    const current = isPlainObject(existing[name]) ? { ...(existing[name] as Record<string, unknown>) } : {};
    current["mode"] = desiredEntry["mode"];
    if (name === "orchestrator") {
      current["permissions"] = [
        ...withoutConfigEditRules(current["permissions"]),
        ...editRules(PROJECT_CONFIG_EDIT_RESOURCES, "ask"),
      ];
    }
    existing[name] = current;
  }
  // The built-in plan agent is not a library agent, so it is not in `settings`.
  // Apply only its capability rules and preserve a user model, system, or
  // description. This is the migration path for existing configs too.
  const plan = isPlainObject(existing["plan"]) ? { ...(existing["plan"] as Record<string, unknown>) } : {};
  plan["mode"] = typeof plan["mode"] === "string" ? plan["mode"] : "primary";
  plan["permissions"] = planPermissions();
  existing["plan"] = plan;
  config["agents"] = existing;
}

/** Ensures the top-level config guard is present and last. */
export function applyConfigGuard(config: Record<string, unknown>): void {
  config["permissions"] = [
    ...withoutConfigEditRules(config["permissions"]),
    ...editRules(ALL_CONFIG_EDIT_RESOURCES, "deny"),
  ];
}

export interface OpencodeConfigResult {
  readonly status: ConfigStatus;
  readonly path: string;
}

export interface OpencodeConfigOptions {
  readonly dir?: string;
  readonly scope?: string;
  readonly force?: boolean;
  readonly dryRun?: boolean;
  readonly packageRoot?: string;
  readonly settings?: LoadedAgentSettings;
}

function renderConfig(content: string, settings: LoadedAgentSettings): string {
  const parsed = parseJsonUnknown(content);
  if (!parsed.ok || !isRecord(parsed.value)) {
    throw new Error(`invalid opencode.json template: ${parsed.ok ? "expected a JSON object" : parsed.error.message}`);
  }
  const config: Record<string, unknown> = { ...parsed.value };
  applyManagedAgents(config, settings);
  applyConfigGuard(config);
  return `${JSON.stringify(config, null, 2)}\n`;
}

// Write or merge opencode.json for the OpenCode target. The managed agent
// entries and config guard are always present; unrelated user keys are kept.
export async function writeOpencodeConfig({
  dir = process.cwd(),
  scope = "global",
  force = false,
  dryRun = false,
  packageRoot = PACKAGE_ROOT,
  settings: providedSettings,
}: OpencodeConfigOptions = {}): Promise<OpencodeConfigResult> {
  if (!isOneOf(scope, INSTALL_SCOPES)) {
    throw new Error(`unknown scope "${scope}"; expected global or project`);
  }
  const targetPath = scope === "global"
    ? join(homeDir(), ".config", "opencode", "opencode.json")
    : join(dir, "opencode.json");
  const settings = providedSettings ?? await loadAgentSettings({ packageRoot, projectDir: dir, includeUserFiles: false });

  let template = await readFile(join(packageRoot, "opencode.json"), "utf8");
  if (scope === "project") {
    template = template
      .replace(/"\{env:HOME\}\/\.config\/junamis\/skills\/skills"/g, '"./.config/junamis/skills/skills"')
      .replace(/"\{env:HOME\}\/\.config\/junamis\/skills\/\*\.md"/g, '"./.config/junamis/skills/*.md"')
      .replace(/"\{env:HOME\}\/\.agents\/skills"/g, '"./.agents/skills"');
  }
  const desired = renderConfig(template, settings);

  if (existsSync(targetPath) && !force) {
    const raw = await readFile(targetPath, "utf8");
    const parsed = parseJsonUnknown(raw);
    if (!parsed.ok || !isRecord(parsed.value)) {
      return { status: "invalid", path: targetPath };
    }
    const merged: Record<string, unknown> = { ...parsed.value };
    applyManagedAgents(merged, settings);
    applyConfigGuard(merged);
    if (JSON.stringify(sortValue(merged)) === JSON.stringify(sortValue(parsed.value))) {
      return { status: "unchanged", path: targetPath };
    }
    if (dryRun) return { status: "would-write", path: targetPath };
    await writeFile(`${targetPath}.bak`, raw, "utf8");
    await writeFile(targetPath, `${JSON.stringify(merged, null, 2)}\n`, "utf8");
    return { status: "written", path: targetPath };
  }
  if (dryRun) {
    return { status: existsSync(targetPath) ? "would-replace" : "would-write", path: targetPath };
  }

  await mkdir(dirname(targetPath), { recursive: true });
  await writeFile(targetPath, desired, "utf8");
  return { status: "written", path: targetPath };
}

/** Copies the restrictions schema and default project file when absent. */
export async function writeRestrictionsTemplate({
  dir,
  force = false,
  dryRun = false,
  packageRoot = PACKAGE_ROOT,
}: {
  readonly dir: string;
  readonly force?: boolean;
  readonly dryRun?: boolean;
  readonly packageRoot?: string;
}): Promise<void> {
  const pairs = [
    [join(packageRoot, "schemas", "opencode.restrictions.schema.json"), join(dir, ".junamis", "schemas", "opencode.restrictions.schema.json")],
    [join(packageRoot, "library", "opencode.restrictions.json"), join(dir, "opencode.restrictions.json")],
  ] as const;
  for (const [source, target] of pairs) {
    if (existsSync(target) && !force) continue;
    if (dryRun) continue;
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, await readFile(source, "utf8"), "utf8");
  }
}

export interface AgentConfigWriteResult {
  readonly status: "written" | "would-write" | "kept" | "unchanged" | "skipped" | "invalid";
  readonly path: string;
  readonly agents?: number;
  readonly error?: string;
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortValue);
  if (isRecord(value)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) out[key] = sortValue(value[key]);
    return out;
  }
  return value;
}

/** The `agents` block an OpenCode config should carry for these settings. */
export function buildAgentsBlock(settings: LoadedAgentSettings): Record<string, Record<string, unknown>> {
  const block: Record<string, Record<string, unknown>> = {};
  for (const name of Object.keys(settings.effective).sort()) {
    const agent = settings.effective[name];
    if (!agent || !agent.enabled) continue;
    const entry: Record<string, unknown> = { mode: agentMode(name) };
    if (name === "orchestrator") entry["permissions"] = editRules(PROJECT_CONFIG_EDIT_RESOURCES, "ask");
    block[name] = entry;
  }
  return block;
}

/** Copies the shipped example to `agents.json` when the user has none. */
export async function writeAgentExample({
  scope = "global",
  dir = process.cwd(),
  force = false,
  dryRun = false,
  packageRoot = PACKAGE_ROOT,
}: {
  readonly scope?: InstallScope;
  readonly dir?: string;
  readonly force?: boolean;
  readonly dryRun?: boolean;
  readonly packageRoot?: string;
} = {}): Promise<AgentConfigWriteResult> {
  // Project settings live next to the project marker, not under .config.
  const target = scope === "project"
    ? join(dir, ".junamis", "agents.json")
    : join(configRoot("global"), "agents.json");
  const source = join(packageRoot, "library", "agents.example.json");
  if (existsSync(target) && !force) return { status: "kept", path: target };
  if (dryRun) return { status: "would-write", path: target };
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, await readFile(source, "utf8"), "utf8");
  return { status: "written", path: target };
}

/**
 * Rewrites only the managed `agents` block of an existing opencode.json.
 * Every other key is preserved. A `.bak` is written before the change.
 */
export async function syncAgents({
  scope = "global",
  dir = process.cwd(),
  settings,
  dryRun = false,
}: {
  readonly scope?: InstallScope;
  readonly dir?: string;
  readonly settings: LoadedAgentSettings;
  readonly dryRun?: boolean;
}): Promise<AgentConfigWriteResult> {
  const path = scope === "global"
    ? join(homeDir(), ".config", "opencode", "opencode.json")
    : join(dir, "opencode.json");
  if (!existsSync(path)) return { status: "skipped", path, agents: 0 };
  const raw = await readFile(path, "utf8");
  const parsed = parseJsonUnknown(raw);
  if (!parsed.ok || !isRecord(parsed.value)) {
    return { status: "invalid", path, error: parsed.ok ? "config must be a JSON object" : parsed.error.message };
  }
  const block = buildAgentsBlock(settings);
  const next: Record<string, unknown> = { ...parsed.value };
  applyManagedAgents(next, settings);
  applyConfigGuard(next);
  if (JSON.stringify(sortValue(next)) === JSON.stringify(sortValue(parsed.value))) {
    return { status: "unchanged", path, agents: Object.keys(block).length };
  }
  if (dryRun) return { status: "would-write", path, agents: Object.keys(block).length };
  await writeFile(`${path}.bak`, raw, "utf8");
  await writeFile(path, `${JSON.stringify(next, null, 2)}\n`, "utf8");
  return { status: "written", path, agents: Object.keys(block).length };
}

function reportAgentConfig(result: AgentConfigWriteResult): void {
  const c = palette();
  const detail = result.error ? ` (${result.error})` : "";
  const count = result.agents === undefined ? "" : `, ${String(result.agents)} agents`;
  const label = result.status === "written" || result.status === "unchanged"
    ? c.green(result.status)
    : result.status === "invalid"
      ? c.red(result.status)
      : c.yellow(result.status);
  console.log(`${c.cyan("agent settings:")} ${label} ${c.gray(result.path)}${count}${detail}`);
}

function palette(): Colors {
  return createColors({ enabled: colorsEnabled() });
}

function reportGuide(result: GuideResult, projectDir: string): void {
  const c = palette();
  if (result.status === "created") {
    console.log(`${c.cyan("guide:")} wrote ${c.gray(result.path)}`);
    console.log(`${c.cyan("marker:")} ${c.gray(join(projectDir, MARKER_PATH))}`);
  } else if (result.status === "exists") {
    console.log(`${c.cyan("guide:")} ${GUIDE_NAME} already written by junamis-skills ${result.version}; nothing to do.`);
    console.log(c.yellow("guide: use --force to rewrite it."));
  } else if (result.status === "kept-user-file") {
    console.log(`${c.cyan("guide:")} ${c.gray(result.path)} exists and was not written by junamis-skills; left unchanged.`);
    console.log(c.yellow("guide: use --force to replace it."));
  } else {
    console.log(`${c.cyan("guide:")} ${String(result.status)} (${c.gray(result.path)})`);
  }
}

function reportConfig(result: OpencodeConfigResult): void {
  const c = palette();
  if (result.status === "written") console.log(`${c.cyan("config:")} wrote ${c.gray(result.path)}`);
  else if (result.status === "unchanged") console.log(`${c.cyan("config:")} unchanged (${c.gray(result.path)})`);
  else if (result.status === "kept") console.log(`${c.yellow("config:")} left unchanged; use --force (${c.gray(result.path)})`);
  else if (result.status === "invalid") console.log(`${c.red("config:")} invalid JSON; left unchanged (${c.gray(result.path)})`);
  else if (result.status === "would-write") console.log(`${c.cyan("config:")} would write ${c.gray(result.path)}`);
  else if (result.status === "would-replace") console.log(`${c.cyan("config:")} would replace ${c.gray(result.path)} (--force)`);
  else console.log(`${c.cyan("config:")} ${String(result.status)} (${c.gray(result.path)})`);
}

function reportLibrary(args: { readonly agent?: string; readonly dryRun: boolean }, scope: InstallScope, result: LibraryInstallResult, version: string): number {
  const c = palette();
  const counts: Record<string, number> = {};
  for (const a of [...result.actions, ...(result.linkActions ?? [])]) {
    counts[a.action] = (counts[a.action] ?? 0) + 1;
  }
  const summary = Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ") || "nothing";
  console.log(`${c.cyan("library")} for ${args.agent} (junamis-skills ${version}, ${scope}): ${c.gray(summary)}`);

  if (args.dryRun) {
    for (const a of result.actions) console.log(`  ${a.action.padEnd(24)} ${c.gray(a.path)}`);
    for (const a of result.linkActions ?? []) console.log(`  ${a.action.padEnd(24)} ${c.gray(a.path)} -> ${c.gray(String(a.target))}`);
  }
  for (const p of result.stale) console.log(`  ${args.dryRun ? "would remove" : "removed"} stale ${c.gray(p)}`);
  for (const warning of result.warnings ?? []) console.warn(c.yellow(`  warning: ${warning}`));

  if (!result.ok) {
    console.error(c.red(`\n${result.conflicts.length} library file(s) were edited by you and are not managed by junamis-skills:`));
    for (const p of result.conflicts) console.error(c.red(`  ${p}`));
    console.error(c.yellow("Review them. Run again with --force to overwrite, or move your copy elsewhere."));
    return 1;
  }
  if (args.dryRun) console.log(c.green("library: dry run, nothing was written."));
  return 0;
}

/** Injectable dependencies, so tests never touch the network. */
export interface InitDeps {
  readonly writeGuide?: typeof writeGuide;
  readonly writeOpencodeConfig?: typeof writeOpencodeConfig;
  readonly planLibraryInstall?: typeof planLibraryInstall;
  readonly applyLibraryInstall?: typeof applyLibraryInstall;
  readonly installExternal?: typeof installExternal;
  readonly packageVersion?: () => Promise<string>;
}

export interface InitArgs {
  readonly agent?: string;
  readonly scope?: string | null;
  readonly dir: string;
  readonly force: boolean;
  readonly dryRun: boolean;
  readonly writeAgentConfig?: boolean;
  readonly syncAgents?: boolean;
}

/** The external install tally plus the dry-run count. */
export interface InitExternalSummary extends ExternalInstallResult {
  readonly planned?: number;
}

export interface InitResult {
  readonly exitCode: number;
  readonly scope: InstallScope;
  readonly external: InitExternalSummary;
}

/**
 * Run `init` with injectable dependencies so tests never touch the network.
 * deps may override writeGuide, writeOpencodeConfig, planLibraryInstall,
 * applyLibraryInstall, installExternal, and packageVersion.
 */
export async function runInit(args: InitArgs, deps: InitDeps = {}): Promise<InitResult> {
  const d = {
    writeGuide: deps.writeGuide ?? writeGuide,
    writeOpencodeConfig: deps.writeOpencodeConfig ?? writeOpencodeConfig,
    planLibraryInstall: deps.planLibraryInstall ?? planLibraryInstall,
    applyLibraryInstall: deps.applyLibraryInstall ?? applyLibraryInstall,
    installExternal: deps.installExternal ?? installExternal,
    packageVersion: deps.packageVersion ?? packageVersion,
  };
  const agent = args.agent ?? "opencode";
  if (!isOneOf(agent, INIT_AGENTS)) {
    throw new Error(`unknown agent "${agent}"; expected one of: ${INIT_AGENTS.join(", ")}`);
  }
  const scope = resolvedScope(args.scope, "global");
  const c = palette();
  let exitCode = 0;
  // Loaded once: the library render and the optional OpenCode sync must agree.
  const settings = await loadAgentSettings({ packageRoot: PACKAGE_ROOT, projectDir: args.dir });

  // 1. Guide.
  if (args.dryRun) {
    const guidePath = join(args.dir, GUIDE_NAME);
    const exists = existsSync(guidePath);
    console.log(`${c.cyan("guide:")} ${exists && !args.force ? "present, would not rewrite without --force" : `would write ${c.gray(guidePath)}`}`);
  } else {
    reportGuide(await d.writeGuide({ projectDir: args.dir, force: args.force }), args.dir);
  }

  // 2. opencode.json. A project install always gets one; a global install
  // writes the OpenCode config only for the OpenCode target.
  const writesConfig = scope === "project" || agent === "opencode";
  if (!writesConfig) {
    console.log(`${c.cyan("config:")} skipped (global config is OpenCode-only)`);
  } else {
    reportConfig(await d.writeOpencodeConfig({
      dir: args.dir,
      scope,
      force: args.force,
      dryRun: args.dryRun,
      settings,
    }));
  }

  if (scope === "project") {
    await writeRestrictionsTemplate({ dir: args.dir, force: args.force, dryRun: args.dryRun });
    if (!args.dryRun) {
      await applyRestrictions({ projectDir: args.dir, scope: "project" });
    }
  }

  if (args.writeAgentConfig) {
    reportAgentConfig(await writeAgentExample({ scope, dir: args.dir, force: args.force, dryRun: args.dryRun }));
  }
  if (writesConfig && args.syncAgents) {
    reportAgentConfig(await syncAgents({ scope, dir: args.dir, settings, dryRun: args.dryRun }));
  }

  // 3. Library.
  const version = await d.packageVersion();
  const files: LibraryPlan = await d.planLibraryInstall({
    packageRoot: PACKAGE_ROOT,
    agent,
    scope,
    projectDir: args.dir,
    settings,
  });
  const libraryResult = await d.applyLibraryInstall({
    agent,
    files,
    version,
    force: args.force,
    dryRun: args.dryRun,
    scope,
    projectDir: args.dir,
  });
  exitCode ||= reportLibrary(args, scope, libraryResult, version);

  // 4. Every pinned external skill, non-interactively, for targets with a
  // verified scanned installer. Library-only targets skip this step.
  const externalSupported = supportsExternalInstall(agent);
  let external: InitExternalSummary = { groups: 0, installed: 0, skipped: 0, failed: 0, planned: 0 };
  if (!externalSupported) {
    console.log(`${c.cyan("external:")} skipped (no scanned installer for ${agent})`);
  } else if (args.dryRun) {
    const names = await lockSkillNames();
    external = { ...external, planned: names.length };
    console.log(`${c.cyan("external:")} ${names.length} pinned skills would be installed with skillsio`);
  } else {
    validateInstaller("skillsio");
    validateAgent(agent);
    external = await d.installExternal({
      lockPath: join(PACKAGE_ROOT, "skills-lock.json"),
      agent,
      installer: "skillsio",
    });
    console.log(`${c.cyan("external:")} ${external.installed} installed, ${external.skipped} skipped, ${external.failed} failed`);
    if (external.failed > 0) exitCode = 1;
  }

  // 5. Summary.
  console.log(`\n${c.cyan("summary:")}`);
  console.log(`  ${c.gray("guide:")}    ${args.dryRun ? c.yellow("planned") : c.green("done")}`);
  console.log(`  ${c.gray("config:")}   ${writesConfig ? (args.dryRun ? c.yellow("planned") : c.green("done")) : "skipped"}`);
  console.log(`  ${c.gray("library:")}  ${args.dryRun ? c.yellow("planned") : c.green("done")} (${scope})`);
  console.log(`  ${c.gray("external:")} ${!externalSupported ? "skipped" : args.dryRun ? c.yellow(`planned (${String(external.planned)})`) : `${external.installed} installed, ${external.skipped} skipped, ${external.failed} failed`}`);
  console.log(`  ${c.gray("exit:")}     ${exitCode === 0 ? c.green("ok") : c.yellow("needs attention")}`);

  return { exitCode, scope, external };
}

export function statusLocations(
  agentId: string,
  scope: ScopeSelection = "all",
  projectDir: string = process.cwd(),
): StatusLocation[] {
  const target = getTarget(agentId);
  if (!target) throw new Error(`unknown agent "${agentId}"`);
  if (!isOneOf(scope, ALL_SCOPES)) {
    throw new Error(`unknown scope "${scope}"; expected global, project, or all`);
  }

  const scopes: InstallScope[] = scope === "all" ? ["global", "project"] : [scope];
  return scopes.map((installScope) => ({
    scope: installScope,
    skillsDir: installScope === "project" ? target.projectSkillsDir(projectDir) : target.globalSkillsDir(),
    librarySkillsDir: installScope === "project" ? target.projectLibrarySkillsDir(projectDir) : target.librarySkillsDir(),
    canonicalAgentsDir: installScope === "project"
      ? target.projectLibraryAgentsCanonicalDir(projectDir)
      : target.libraryAgentsCanonicalDir(),
    agentsDir: installScope === "project" ? target.projectAgentsDir(projectDir) : target.libraryAgentsDir(),
    manifestPath: manifestPath(agentId, installScope, projectDir),
  }));
}

async function canonicalAgents(dir: string): Promise<string[] | null> {
  if (!existsSync(dir)) return null;
  const entries = await readdir(dir, { withFileTypes: true });
  return entries.filter((e) => e.isFile() && e.name.endsWith(".md")).map((e) => e.name).sort();
}

function describeAgentLink(canonicalPath: string, linkPath: string): string {
  let stat: ReturnType<typeof lstatSync>;
  try {
    stat = lstatSync(linkPath);
  } catch (error) {
    if (isRecord(error) && error["code"] === "ENOENT") return "missing";
    const code = isRecord(error) ? error["code"] : undefined;
    return `unreadable (${typeof code === "string" ? code : "error"})`;
  }
  if (stat.isSymbolicLink()) {
    const current = readlinkSync(linkPath);
    return resolve(dirname(linkPath), current) === resolve(canonicalPath)
      ? "linked"
      : `wrong target (${current})`;
  }
  if (stat.isFile()) return "regular file (not a link)";
  return "not a file";
}

// Legacy leftovers from the flat layout. Reported only; never deleted.
async function legacyLeftovers(scope: InstallScope, projectDir: string): Promise<string[]> {
  const parent = legacyConfigParent(scope, projectDir);
  const found: string[] = [];
  if (!existsSync(parent)) return found;
  for (const entry of await readdir(parent, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".md")) {
      found.push(`${join(parent, entry.name)} (legacy shared doc)`);
    }
  }
  if (existsSync(join(parent, "installed"))) {
    found.push(`${join(parent, "installed")} (legacy manifest directory)`);
  }
  const root = configRoot(scope, projectDir);
  if (existsSync(root)) {
    const known = new Set(["skills", "agents", "installed"]);
    for (const entry of await readdir(root, { withFileTypes: true })) {
      if (entry.isDirectory() && !known.has(entry.name)) {
        found.push(`${join(root, entry.name)} (legacy flat skill folder)`);
      }
    }
  }
  return found;
}

async function status(args: CliArgs): Promise<number> {
  const c = palette();
  const scope = args.scope ?? "global";
  if (!isOneOf(scope, ALL_SCOPES)) {
    throw new Error(`unknown scope "${scope}"; expected global, project, or all`);
  }
  const scopes: InstallScope[] = scope === "all" ? ["global", "project"] : [scope];
  const failures: string[] = [];
  const check = (label: string, pass: boolean, detail: string = ""): boolean => {
    console.log(`${pass ? c.green("✔") : c.red("✖")} ${label}${detail ? `: ${c.gray(detail)}` : ""}`);
    if (!pass) failures.push(label);
    return pass;
  };

  // Guide and marker describe the project. A missing guide is informational:
  // only a present but malformed marker is a real problem.
  const guidePath = join(args.dir, GUIDE_NAME);
  const guideExists = existsSync(guidePath);
  console.log(`${c.cyan("project:")}  ${c.gray(args.dir)}`);
  console.log(`${c.cyan("package:")}  ${c.gray(PACKAGE_ROOT)}`);
  console.log(`${c.cyan("guide:")}    ${guideExists ? c.green("present") : "missing"} (${GUIDE_NAME})`);

  const markerPath = join(args.dir, MARKER_PATH);
  let marker: GuideMarker | null = null;
  let markerProblem: string | null = null;
  if (existsSync(markerPath)) {
    const parsed = await readJsonObject(markerPath);
    if (!parsed.ok) {
      markerProblem = parsed.error;
    } else {
      const writtenAt = parsed.value["writtenAt"];
      const version = parsed.value["version"];
      if (typeof writtenAt !== "string" || typeof version !== "string") {
        markerProblem = "writtenAt and version must be strings";
      } else {
        const guide = parsed.value["guide"];
        marker = { guide: typeof guide === "string" ? guide : "", writtenAt, version };
      }
    }
  }
  console.log(`${c.cyan("marker:")}   ${marker ? `written ${marker.writtenAt} by ${marker.version}` : "none"}`);
  if (markerProblem) {
    console.error(c.red(`✖ invalid marker ${markerPath}: ${markerProblem}`));
    failures.push("marker");
  }

  // Per-target counts and library manifests. Missing directories and manifests
  // are informational: a target can be detected without this package being
  // installed for it. A present manifest is always validated.
  console.log(c.cyan("agents:"));
  for (const t of targets) {
    const detected = t.detect();
    console.log(`  ${t.label.padEnd(12)} ${detected ? c.green("detected") : c.gray("not found")}`);
    for (const location of statusLocations(t.id, scope, args.dir)) {
      const libraryCount = await countSkills(location.librarySkillsDir);
      const externalCount = await countSkills(location.skillsDir);
      const state = (count: number | null): string => (count === null ? "no skills dir" : `${count} skill folders`);
      console.log(`    ${location.scope.padEnd(8)} internal ${location.librarySkillsDir} (${state(libraryCount)})`);
      console.log(`    ${location.scope.padEnd(8)} external ${location.skillsDir} (${state(externalCount)})`);

      const agentNames = await canonicalAgents(location.canonicalAgentsDir);
      if (agentNames === null) {
        console.log(`    ${location.scope.padEnd(8)} canonical agents ${location.canonicalAgentsDir} (none)`);
      } else {
        console.log(`    ${location.scope.padEnd(8)} canonical agents ${location.canonicalAgentsDir} (${agentNames.length} agents)`);
        for (const name of agentNames) {
          const linkPath = join(location.agentsDir, name);
          console.log(`      agent ${name.replace(/\.md$/, "")}: ${describeAgentLink(join(location.canonicalAgentsDir, name), linkPath)}`);
        }
      }

      if (!existsSync(location.manifestPath)) {
        console.log(`      library not installed in ${location.scope} scope`);
        continue;
      }
      const parsed = await readJsonObject(location.manifestPath);
      if (!parsed.ok) {
        console.error(c.red(`✖ library manifest invalid (${location.manifestPath}): ${parsed.error}`));
        failures.push("library manifest");
        continue;
      }
      const problem = describeLibraryManifest(parsed.value);
      if (problem) {
        console.error(c.red(`✖ library manifest invalid (${location.manifestPath}): ${problem}`));
        failures.push("library manifest");
        continue;
      }
      const manifestFiles = parsed.value["files"];
      const fileCount = Array.isArray(manifestFiles) ? manifestFiles.length : 0;
      console.log(`      library ${String(parsed.value["version"])} installed ${String(parsed.value["installedAt"])} (${fileCount} files)`);
    }
  }

  // Older installs used a flat layout. Report leftovers without failing and
  // without deleting anything; migration is the user's decision.
  for (const installScope of scopes) {
    const legacy = await legacyLeftovers(installScope, args.dir);
    for (const item of legacy) console.log(`legacy (${installScope}, informational): ${item}`);
  }

  // opencode.json validity for the selected scopes.
  const candidates: Array<{ readonly scope: InstallScope; readonly path: string }> = [
    { scope: "project", path: join(args.dir, "opencode.json") },
    { scope: "global", path: join(homeDir(), ".config", "opencode", "opencode.json") },
  ];
  for (const candidate of candidates) {
    if (!scopes.includes(candidate.scope)) continue;
    if (!existsSync(candidate.path)) {
      if (candidate.scope === "project") {
        check("config (project)", false, `missing ${candidate.path}`);
      } else {
        console.log(`config (${candidate.scope}): missing (${candidate.path})`);
      }
      continue;
    }
    const parsed = await readJsonObject(candidate.path);
    if (!parsed.ok) {
      check(`config (${candidate.scope})`, false, `${candidate.path}: ${parsed.error}`);
      continue;
    }
    const permissions = parsed.value["permissions"];
    const mcp = parsed.value["mcp"];
    const plugins = parsed.value["plugins"];
    const agents = parsed.value["agents"];
    const valid = parsed.value["permission"] === undefined
      && Array.isArray(permissions)
      && permissions.length > 0
      && isPlainObject(mcp)
      && isPlainObject(mcp["servers"])
      && Array.isArray(plugins)
      && (agents === undefined || isPlainObject(agents));
    check(
      `config (${candidate.scope})`,
      valid,
      valid
        ? `${candidate.path} V2 permissions, mcp, plugins, and agents present`
        : `${candidate.path}: expected V2 permissions array, mcp.servers object, plugins array, and an optional agents object`,
    );
  }

  // External coverage: every pinned skill is present under the external
  // skills directory used by the OpenCode target. Report only; a missing skill
  // is not a status failure.
  const lockNames = await lockSkillNames();
  const opencode = getTarget("opencode");
  if (!opencode) throw new Error('unknown agent "opencode"');
  const externalDir = opencode.globalSkillsDir();
  const missing = lockNames.filter((name) => !existsSync(join(externalDir, name)));
  const coverage = `${lockNames.length - missing.length}/${lockNames.length}`;
  const coverageDetail = missing.length === 0 ? `${coverage} in ${externalDir}` : `${coverage}; missing ${missing.join(", ")}`;
  console.log(`${c.cyan("external coverage:")} ${missing.length === 0 ? c.green(coverageDetail) : c.yellow(coverageDetail)}`);

  // SECURITY.md is the recorded scan vetted at install time. Report its status
  // without failing; the scan record is part of the package, not the install.
  const securityPath = join(PACKAGE_ROOT, "SECURITY.md");
  let securityMonth: string | null = null;
  if (existsSync(securityPath)) {
    const text = await readFile(securityPath, "utf8");
    securityMonth = text.match(/^Last external scan:\s*(\d{4}-\d{2})/m)?.[1] ?? null;
  }
  console.log(
    `${c.cyan("SECURITY.md scan record:")} ${securityMonth ? `${c.gray(securityPath)} (last external scan ${securityMonth})` : c.yellow(`${securityPath} is missing or has no Last external scan line`)}`,
  );

  if (args.showAgents) {
    try {
      const settings = await loadAgentSettings({ packageRoot: PACKAGE_ROOT, projectDir: args.dir });
      console.log(c.cyan("agent settings:"));
      for (const name of Object.keys(settings.effective).sort()) {
        const agent = settings.effective[name];
        if (!agent) continue;
        const model = resolveModelForTarget(agent.model, "opencode") ?? "(target default)";
        const fallback = agent.fallback_models.length > 0 ? ` +${String(agent.fallback_models.length)} fallback` : "";
        console.log(`  ${agent.enabled ? c.green("on ") : c.gray("off")} ${name.padEnd(15)} ${agent.source.padEnd(8)} ${model}${fallback}`);
      }
      const routing = Object.entries(settings.routing);
      if (routing.length > 0) {
        console.log(`  routing: ${routing.map(([from, to]) => `${from}->${to}`).join(", ")}`);
      }
      console.log(`  files: ${settings.files.length > 0 ? settings.files.map((file) => file.path).join(", ") : "none"}`);
    } catch (error) {
      console.error(c.red(`✖ agent settings invalid: ${(error as Error).message}`));
      failures.push("agent settings");
    }
  }

  const passed = failures.length === 0;
  console.log(`\n${c.cyan("status:")} ${passed ? c.green("ok") : c.yellow(`${failures.length} required check(s) failed`)}`);
  if (!passed) process.exitCode = 1;
  return passed ? 0 : 1;
}

/** `restrictions apply|show|explain|check`. */
export async function runRestrictions(args: CliArgs): Promise<number> {
  const c = palette();
  const sub = args.subcommand ?? "show";
  const scope: "project" | "global" = args.scope === "global" ? "global" : "project";
  const globalFile = await readRestrictions(restrictionsPath("global", args.dir));
  const projectFile = scope === "project" ? await readRestrictions(restrictionsPath("project", args.dir)) : null;
  const effective = mergeRestrictions(globalFile, projectFile);

  if (sub === "apply") {
    const result = await applyRestrictions({
      projectDir: args.dir,
      scope,
      dryRun: args.dryRun,
      allowDangerous: args.allowDangerous,
    });
    if (result.status === "invalid") {
      console.error(c.red(`restrictions: invalid or missing ${result.path}`));
      return 1;
    }
    console.log(
      `${c.cyan("restrictions:")} ${result.status} ${c.gray(result.path)} ` +
      `(${result.changed.length} agent${result.changed.length === 1 ? "" : "s"} changed)`,
    );
    if (result.changed.length > 0) console.log(`  ${result.changed.join(", ")}`);
    return 0;
  }

  if (sub === "show") {
    if (args.json) {
      console.log(JSON.stringify({ global: globalFile, project: projectFile, effective }, null, 2));
      return 0;
    }
    console.log(`${c.cyan("restrictions:")} ${c.gray(scope)}`);
    for (const [name, rules] of Object.entries(effective.agents)) {
      console.log(`  ${name} (${effective.sources[name] ?? "default"})`);
      for (const rule of rules) console.log(`    ${rule.action} ${rule.resource} -> ${rule.effect}`);
    }
    if (Object.keys(effective.agents).length === 0) console.log("  no agent restrictions");
    return 0;
  }

  if (sub === "explain") {
    if (args.action === null || args.resource === null) {
      throw new Error("restrictions explain needs --action and --resource");
    }
    const target = targetFor(scope, args.dir);
    const parsed = existsSync(target.path) ? parseJsonUnknown(await readFile(target.path, "utf8")) : null;
    if (!parsed || !parsed.ok || !isRecord(parsed.value)) {
      throw new Error(`cannot read ${target.path}`);
    }
    const result = explainRestriction(parsed.value, effective, args.agent, args.action, args.resource);
    console.log(
      `${c.cyan("restrictions explain:")} ${args.agent} ${args.action} ${args.resource} -> ` +
      `${result.effect ?? "no match"} ${c.gray(`(${result.source})`)}`,
    );
    return 0;
  }

  if (sub === "check") {
    const result = await restrictionsCheck(args.dir);
    console.log(`${result.ok ? c.green("✔") : c.red("✖")} ${result.reason}`);
    return result.ok ? 0 : 1;
  }

  throw new Error(`unknown restrictions command "${sub}"; use apply, show, explain, or check`);
}

/** `records index|check|new`. */
export async function runRecords(args: CliArgs): Promise<number> {
  const c = palette();
  const sub = args.subcommand ?? "check";
  if (sub === "index") {
    const result = await writeIndex(args.dir);
    console.log(`${c.cyan("records:")} wrote ${c.gray(result.path)} (${result.count} entries)`);
    return 0;
  }
  if (sub === "check") {
    const result = await checkRecords(args.dir);
    if (result.ok) {
      console.log(c.green("✔ records valid"));
      return 0;
    }
    for (const error of result.errors) console.error(c.red(`✖ ${error}`));
    return 1;
  }
  if (sub === "backfill") {
    const result = await backfillRecords(args.dir);
    console.log(`${c.cyan("records:")} ${result.created.length} stub entr${result.created.length === 1 ? "y" : "ies"} created`);
    for (const path of result.created) console.log(`  ${c.gray(path)}`);
    return 0;
  }
  if (sub === "new") {
    if (args.kind === null || args.title === null) throw new Error("records new needs --kind and --title");
    if (!RECORD_KINDS.includes(args.kind as (typeof RECORD_KINDS)[number])) {
      throw new Error(`unknown record kind "${args.kind}"`);
    }
    const result = await newRecord(args.dir, args.kind as (typeof RECORD_KINDS)[number], args.title);
    console.log(`${c.cyan("records:")} ${result.id} ${c.gray(result.path)}`);
    return 0;
  }
  throw new Error(`unknown records command "${sub}"; use index, check, backfill, or new`);
}

/** `agents list|explain|check`. */
export async function runAgents(args: CliArgs): Promise<number> {
  const c = palette();
  const sub = args.subcommand ?? "list";
  if (sub === "list") {
    const result = await writeInventory(args.dir, PACKAGE_ROOT);
    if (args.json) {
      console.log(JSON.stringify({ schema_version: 1, agents: result.agents }, null, 2));
    } else {
      console.log(`${c.cyan("agents:")} ${result.agents.length} discovered`);
      for (const agent of result.agents) {
        console.log(
          `  ${agent.dispatchable ? c.green("on ") : c.gray("off")} ${agent.id.padEnd(20)} ` +
          `${agent.mode.padEnd(8)} ${agent.source}`,
        );
      }
      console.log(`  inventory: ${result.path}`);
    }
    return 0;
  }
  if (sub === "check") {
    const agents = await collectAgents(args.dir, PACKAGE_ROOT);
    const errors = checkAgents(agents);
    if (errors.length === 0) {
      console.log(c.green("✔ agent inventory valid"));
      return 0;
    }
    for (const error of errors) console.error(c.red(`✖ ${error}`));
    return 1;
  }
  if (sub === "explain") {
    if (args.capability === null) throw new Error("agents explain needs --capability");
    const agents = await collectAgents(args.dir, PACKAGE_ROOT);
    const routing = await routingFor(args.dir);
    const result = explainAgent(agents, routing, args.capability);
    console.log(
      `${c.cyan("agents explain:")} ${args.capability} -> ` +
      `${result.preferred?.id ?? "no preferred agent"} ${c.gray(`(${result.preferred?.source ?? "none"})`)}`,
    );
    for (const agent of result.alternatives.slice(0, 5)) console.log(`  alternative: ${agent.id}`);
    return 0;
  }
  throw new Error(`unknown agents command "${sub}"; use list, explain, or check`);
}

export async function run(argv: readonly string[]): Promise<InitResult | number | undefined> {
  const args = parseArgs(argv);
  switch (args.command) {
    case "init": {
      const result = await runInit(args);
      if (result.exitCode) process.exitCode = result.exitCode;
      return result;
    }
    case "status":
      return status(args);
    case "sandbox":
      return runSandbox(args);
    case "restrictions":
      return runRestrictions(args);
    case "records":
      return runRecords(args);
    case "agents":
      return runAgents(args);
    case "help":
    case "--help":
    case "-h":
      console.log(HELP);
      return undefined;
    default:
      throw new Error(`unknown command: ${args.command}. Use "init", "status", "sandbox", "restrictions", "records", or "agents".`);
  }
}

/** `sandbox enable|status|disable --dir <path>`. */
export async function runSandbox(args: CliArgs): Promise<number> {
  const c = palette();
  const sub = args.subcommand ?? "status";
  if (sub === "enable") {
    const result = await enableSandbox({ dir: args.dir, force: args.force, adopt: args.adopt, dryRun: args.dryRun });
    console.log(`${c.cyan("sandbox:")} ${result.status === "enabled" ? c.green("enabled") : c.yellow(result.status)} ${c.gray(result.dir)}`);
    for (const action of result.actions) console.log(`  ${action}`);
    if (result.status === "enabled" || result.status === "would-enable") {
      console.log(c.yellow("  warning: every permission is allowed in this directory; use a disposable environment"));
    }
    return 0;
  }
  if (sub === "disable") {
    const result = await disableSandbox({ dir: args.dir, force: args.force });
    console.log(`${c.cyan("sandbox:")} ${result.status === "disabled" ? c.green("disabled") : c.gray(result.status)} ${c.gray(result.dir)}`);
    for (const action of result.actions) console.log(`  ${action}`);
    return 0;
  }
  if (sub === "status") {
    const state = await sandboxState(args.dir);
    console.log(`${c.cyan("sandbox:")} ${state.marker ? c.green("marked") : c.gray("not a sandbox")} ${c.gray(state.dir)}`);
    console.log(`  profile:      ${state.profile ?? "none"}`);
    console.log(`  unrestricted: ${state.unrestricted ? c.yellow("yes") : "no"}`);
    console.log(`  config:       ${state.configPath}`);
    return 0;
  }
  throw new Error(`unknown sandbox command "${sub}"; use enable, status, or disable`);
}
