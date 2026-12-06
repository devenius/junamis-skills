import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import type { InstallScope } from "./types/index.js";

// Single source of truth for where this package writes.
//
// The npm package is @devenius/junamis-skills, so its segment under
// ~/.config/junamis is "skills". The resulting tree is:
//
//   <configRoot>/skills/<name>/SKILL.md        internal (library) skills
//   <configRoot>/agents/<name>.md              canonical agent definitions
//   <configRoot>/{HANDOFF,SAFETY,EXTERNAL,SECURITY}.md
//   <configRoot>/installed/library-<agent>.json
//
// Target-specific agents directories are link destinations only; the canonical
// file always lives in <configRoot>/agents.

export const PROJECT_SEGMENT = "skills";

// Resolve the user's home directory. `HOME` wins when it is set, so tests and
// sandboxes can redirect the whole config tree; on Windows `os.homedir()` reads
// USERPROFILE and would ignore `HOME`, which made the install paths untestable.
export function homeDir(): string {
  const fromEnv = process.env["HOME"];
  return typeof fromEnv === "string" && fromEnv.length > 0 ? fromEnv : homedir();
}

export function configRoot(scope: InstallScope = "global", projectDir: string = process.cwd()): string {
  if (scope === "project") {
    return join(projectDir, ".config", "junamis", PROJECT_SEGMENT);
  }
  return join(homeDir(), ".config", "junamis", PROJECT_SEGMENT);
}

// The legacy root, before the nested layout. Used only to report leftovers;
// nothing is ever written or deleted there by this package.
export function legacyConfigParent(scope: InstallScope = "global", projectDir: string = process.cwd()): string {
  if (scope === "project") {
    return join(projectDir, ".config", "junamis");
  }
  return join(homeDir(), ".config", "junamis");
}

export function internalSkillsDir(scope: InstallScope = "global", projectDir: string = process.cwd()): string {
  return join(configRoot(scope, projectDir), "skills");
}

export function canonicalAgentsDir(scope: InstallScope = "global", projectDir: string = process.cwd()): string {
  return join(configRoot(scope, projectDir), "agents");
}

export function sharedDocsDir(scope: InstallScope = "global", projectDir: string = process.cwd()): string {
  return configRoot(scope, projectDir);
}

export function manifestPath(agentId: string, scope: InstallScope = "global", projectDir: string = process.cwd()): string {
  return join(configRoot(scope, projectDir), "installed", `library-${agentId}.json`);
}

// Optional per-agent settings. Global by default; a project file overrides it.
export function agentSettingsPath(scope: InstallScope = "global", projectDir: string = process.cwd()): string {
  if (scope === "project") {
    return join(projectDir, ".junamis", "agents.json");
  }
  return join(configRoot("global"), "agents.json");
}

/** The shared Git directory, whose parent is the primary checkout. */
export function sharedGitDir(projectDir: string): string | null {
  const result = spawnSync("git", ["-C", projectDir, "rev-parse", "--path-format=absolute", "--git-common-dir"], {
    encoding: "utf8",
    timeout: 10_000,
  });
  if (result.status !== 0) return null;
  const text = (result.stdout ?? "").trim();
  if (text.length === 0) return null;
  return resolve(text);
}

/**
 * The main checkout that owns the shared Git directory, or the project itself
 * when it is not a Git repository. Plans authored in the main checkout stay
 * visible to a session running in a linked worktree.
 */
export function mainCheckout(projectDir: string): string {
  const gitDir = sharedGitDir(projectDir);
  return gitDir ? dirname(gitDir) : resolve(projectDir);
}
