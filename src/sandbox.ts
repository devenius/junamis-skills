// Sandbox profile: a marker-gated, disposable directory whose opencode.json
// grants every permission and points its instructions at the sandbox rules.
//
// The marker is the only guard. It is never written to the global OpenCode
// config, and `enable` refuses a real checkout that has no marker.

import { existsSync, readFileSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { loadAgentSettings } from "./agents/config.js";
import { applyLibraryInstall, planLibraryInstall } from "./library-install.js";
import { homeDir } from "./paths.js";
import { isRecord, parseJsonUnknown } from "./types/guards.js";
import { PACKAGE_ROOT } from "./guide.js";

export const SANDBOX_MARKER = join(".junamis", "sandbox.json");
export const SANDBOX_RULES = join(".junamis", "SANDBOX-RULES.md");
export const SANDBOX_CONFIG = "opencode.json";

export interface SandboxMarker {
  readonly schema_version: 1;
  readonly profile: "sandbox";
  readonly created_at: string;
  readonly root: string;
}

export interface SandboxResult {
  readonly status: "enabled" | "would-enable" | "disabled" | "skipped";
  readonly dir: string;
  readonly actions: readonly string[];
}

export interface SandboxState {
  readonly dir: string;
  readonly marker: boolean;
  readonly profile: string | null;
  readonly unrestricted: boolean;
  readonly configPath: string;
}

/** Reads the marker, or null when this directory is not a sandbox. */
export function readSandboxMarker(dir: string): SandboxMarker | null {
  const path = join(dir, SANDBOX_MARKER);
  if (!existsSync(path)) return null;
  try {
    const parsed = parseJsonUnknown(readFileSync(path, "utf8"));
    if (!parsed.ok || !isRecord(parsed.value)) return null;
    if (parsed.value["profile"] !== "sandbox") return null;
    return {
      schema_version: 1,
      profile: "sandbox",
      created_at: typeof parsed.value["created_at"] === "string" ? parsed.value["created_at"] : "",
      root: typeof parsed.value["root"] === "string" ? parsed.value["root"] : resolve(dir),
    };
  } catch {
    return null;
  }
}

export function isSandbox(dir: string): boolean {
  return readSandboxMarker(dir) !== null;
}

// The sandbox config is a project-scope file. It must never be the global
// OpenCode config, and it must carry the marker key.
function assertSandboxTarget(dir: string): void {
  const target = resolve(dir);
  const globalOpenCode = resolve(homeDir(), ".config", "opencode");
  if (target === globalOpenCode) {
    throw new Error("refusing to write the sandbox profile to the global OpenCode config");
  }
  if (resolve(join(target, SANDBOX_CONFIG)) === resolve(homeDir(), ".config", "opencode", "opencode.json")) {
    throw new Error("refusing to write the sandbox profile to the global OpenCode config");
  }
}

async function configProfile(dir: string): Promise<{ profile: string | null; isSandbox: boolean }> {
  const path = join(dir, SANDBOX_CONFIG);
  if (!existsSync(path)) return { profile: null, isSandbox: false };
  const raw = await readFile(path, "utf8");
  const parsed = parseJsonUnknown(raw);
  if (!parsed.ok || !isRecord(parsed.value)) return { profile: null, isSandbox: false };
  const profile = parsed.value["_junamis_profile"];
  const value = typeof profile === "string" ? profile : null;
  return { profile: value, isSandbox: value === "sandbox" };
}

export interface EnableSandboxOptions {
  readonly dir: string;
  readonly force?: boolean;
  readonly adopt?: boolean;
  readonly dryRun?: boolean;
  readonly installLibrary?: boolean;
  readonly packageRoot?: string;
}

/** Writes the marker, the rules, the config, and optionally the library. */
export async function enableSandbox({
  dir,
  force = false,
  adopt = false,
  dryRun = false,
  installLibrary = true,
  packageRoot = PACKAGE_ROOT,
}: EnableSandboxOptions): Promise<SandboxResult> {
  assertSandboxTarget(dir);
  const root = resolve(dir);
  const markerPath = join(root, SANDBOX_MARKER);
  const rulesPath = join(root, SANDBOX_RULES);
  const configPath = join(root, SANDBOX_CONFIG);
  const existingMarker = readSandboxMarker(root);
  const entries = existsSync(root) ? await readdir(root) : [];

  if (existingMarker === null && entries.length > 0 && !force && !adopt) {
    throw new Error(
      `refusing to enable a sandbox in non-empty directory ${root}; ` +
        "pass --adopt to mark it as disposable, or choose an empty directory",
    );
  }

  const current = await configProfile(root);
  if (existsSync(configPath) && !current.isSandbox && !force) {
    throw new Error(`refusing to overwrite ${configPath}; it is not a sandbox config (pass --force to replace it)`);
  }

  const actions: string[] = [
    `write ${markerPath}`,
    `write ${rulesPath}`,
    `write ${configPath}`,
  ];

  if (installLibrary) {
    const settings = await loadAgentSettings({ packageRoot, projectDir: root });
    const plan = await planLibraryInstall({ packageRoot, agent: "opencode", scope: "project", projectDir: root, settings });
    await applyLibraryInstall({
      agent: "opencode",
      files: plan,
      version: "sandbox",
      force,
      dryRun,
      scope: "project",
      projectDir: root,
    });
    actions.push(`install the library under ${join(root, ".config", "junamis", "skills")}`);
  }

  if (dryRun) return { status: "would-enable", dir: root, actions };

  await mkdir(join(root, ".junamis"), { recursive: true });
  const marker: SandboxMarker = {
    schema_version: 1,
    profile: "sandbox",
    created_at: new Date().toISOString(),
    root,
  };
  await writeFile(markerPath, `${JSON.stringify(marker, null, 2)}\n`, "utf8");
  await writeFile(rulesPath, await readFile(join(packageRoot, "library", "sandbox", "SANDBOX-RULES.md"), "utf8"), "utf8");
  await writeFile(configPath, await readFile(join(packageRoot, "library", "sandbox", "opencode.json"), "utf8"), "utf8");
  return { status: "enabled", dir: root, actions };
}

/** Removes only the three generated files. */
export async function disableSandbox({
  dir,
  force = false,
}: {
  readonly dir: string;
  readonly force?: boolean;
}): Promise<SandboxResult> {
  const root = resolve(dir);
  const marker = readSandboxMarker(root);
  if (marker === null) return { status: "skipped", dir: root, actions: ["not a sandbox"] };
  const actions: string[] = [];
  const configPath = join(root, SANDBOX_CONFIG);
  if (existsSync(configPath)) {
    const current = await configProfile(root);
    if (current.isSandbox || force) {
      await rm(configPath, { force: true });
      actions.push(`remove ${configPath}`);
    } else {
      actions.push(`kept ${configPath} (not a sandbox config)`);
    }
  }
  for (const path of [join(root, SANDBOX_RULES), join(root, SANDBOX_MARKER)]) {
    if (existsSync(path)) {
      await rm(path, { force: true });
      actions.push(`remove ${path}`);
    }
  }
  return { status: "disabled", dir: root, actions };
}

export async function sandboxState(dir: string): Promise<SandboxState> {
  const root = resolve(dir);
  const marker = readSandboxMarker(root);
  const current = await configProfile(root);
  const permissions = await readPermissions(root);
  return {
    dir: root,
    marker: marker !== null,
    profile: current.profile,
    unrestricted: permissions.length === 1
      && permissions[0]?.action === "*"
      && permissions[0]?.resource === "*"
      && permissions[0]?.effect === "allow",
    configPath: join(root, SANDBOX_CONFIG),
  };
}

interface PermissionRule {
  readonly action: string;
  readonly resource: string;
  readonly effect: string;
}

async function readPermissions(dir: string): Promise<PermissionRule[]> {
  const path = join(dir, SANDBOX_CONFIG);
  if (!existsSync(path)) return [];
  const parsed = parseJsonUnknown(await readFile(path, "utf8"));
  if (!parsed.ok || !isRecord(parsed.value)) return [];
  const raw = parsed.value["permissions"];
  if (!Array.isArray(raw)) return [];
  return raw.filter(isRecord).map((rule) => ({
    action: typeof rule["action"] === "string" ? rule["action"] : "",
    resource: typeof rule["resource"] === "string" ? rule["resource"] : "",
    effect: typeof rule["effect"] === "string" ? rule["effect"] : "",
  }));
}
