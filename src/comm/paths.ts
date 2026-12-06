// Where the CACC keeps its runtime data.
//
// One communication root per project, outside every Git worktree so agents on
// different branches coordinate against the same records. Resolution order:
//
//   1. JUN_COMM_ROOT
//   2. <main-checkout>/.junamis/comm   (parent of the shared git dir)
//   3. <project>/.junamis/comm         (not a git repository)
//
// `.junamis/` is already gitignored by this repository, so nothing here is
// committed.

import { join, dirname, resolve } from "node:path";
import { atomicWriteFile, ensureDir, readJsonFile, writeIfMissing } from "../orchestrator/fsx.js";
import { nowIso } from "../orchestrator/time.js";
import { isRecord } from "../types/guards.js";
import { sharedGitDir } from "../paths.js";
import { makeId } from "./ids.js";

export { sharedGitDir };

export const COMM_SCHEMA_VERSION = 1;

export interface CommPaths {
  readonly root: string;
  readonly projectFile: string;
  readonly dbFile: string;
  readonly ownerFile: string;
  readonly handoffFile: string;
  readonly communication: string;
  readonly groups: string;
  readonly direct: string;
  readonly audit: string;
  readonly decisions: string;
  readonly agents: string;
  readonly orchestrator: string;
}

export interface ProjectFile {
  readonly project_id: string;
  readonly root: string;
  readonly schema_version: number;
  readonly created_at: string;
}

export function commPaths(root: string): CommPaths {
  const communication = join(root, "communication");
  return {
    root,
    projectFile: join(root, "project.json"),
    dbFile: join(communication, "state.sqlite"),
    ownerFile: join(root, "owner.md"),
    handoffFile: join(root, "handoff.md"),
    communication,
    groups: join(communication, "groups"),
    direct: join(communication, "direct"),
    audit: join(communication, "audit"),
    decisions: join(communication, "decisions.jsonl"),
    agents: join(root, "agents"),
    orchestrator: join(root, "orchestrator"),
  };
}

export interface CommRootInput {
  readonly projectDir: string;
  readonly env?: NodeJS.ProcessEnv | Record<string, string | undefined>;
  readonly override?: string | undefined;
}

/** Resolve the communication root without creating it. */
export function resolveCommRoot({ projectDir, env = process.env, override }: CommRootInput): string {
  const fromFlag = override?.trim();
  if (fromFlag) return resolve(fromFlag);
  const fromEnv = env["JUN_COMM_ROOT"];
  if (typeof fromEnv === "string" && fromEnv.trim().length > 0) return resolve(fromEnv.trim());
  const gitDir = sharedGitDir(projectDir);
  if (gitDir) return join(dirname(gitDir), ".junamis", "comm");
  return join(resolve(projectDir), ".junamis", "comm");
}

export interface OpenedProject {
  readonly paths: CommPaths;
  readonly project: ProjectFile;
  readonly created: boolean;
}

/** Read project.json, or initialize it with a stable project id. */
export async function ensureProject(root: string): Promise<OpenedProject> {
  const paths = commPaths(root);
  await ensureDir(root);
  await ensureDir(paths.communication);
  await ensureDir(paths.groups);
  await ensureDir(paths.direct);
  await ensureDir(paths.audit);
  await ensureDir(paths.agents);
  await ensureDir(paths.orchestrator);
  await ensureDir(join(paths.orchestrator, "notifications"));

  const existing = await readJsonFile(paths.projectFile);
  if (existing.exists && !existing.error && isRecord(existing.value)) {
    const value = existing.value;
    const projectId = value["project_id"];
    if (typeof projectId !== "string" || projectId.length === 0) {
      throw new Error(`${paths.projectFile} is missing project_id`);
    }
    const schemaVersion = typeof value["schema_version"] === "number" ? value["schema_version"] : COMM_SCHEMA_VERSION;
    if (schemaVersion > COMM_SCHEMA_VERSION) {
      throw new Error(`${paths.projectFile} has unsupported schema_version ${String(schemaVersion)}`);
    }
    return {
      paths,
      project: {
        project_id: projectId,
        root,
        schema_version: schemaVersion,
        created_at: typeof value["created_at"] === "string" ? value["created_at"] : nowIso(),
      },
      created: false,
    };
  }
  if (existing.exists && existing.error) {
    throw new Error(`${paths.projectFile} is not valid JSON: ${existing.error.message}`);
  }

  const project: ProjectFile = {
    project_id: makeId("prj"),
    root,
    schema_version: COMM_SCHEMA_VERSION,
    created_at: nowIso(),
  };
  const created = await writeIfMissing(paths.projectFile, `${JSON.stringify(project, null, 2)}\n`);
  if (!created) {
    // A concurrent initializer won the race; re-read its record.
    const reread = await ensureProject(root);
    return { ...reread, created: false };
  }
  return { paths, project, created: true };
}

export function credentialPath(paths: CommPaths, instanceId: string): string {
  if (instanceId === "orchestrator") return join(paths.orchestrator, "credentials.json");
  return join(paths.agents, instanceId, "credentials.json");
}

export function notificationDir(paths: CommPaths, instanceId: string): string {
  if (instanceId === "orchestrator") return join(paths.orchestrator, "notifications");
  return join(paths.agents, instanceId, "notifications");
}

export function agentDir(paths: CommPaths, instanceId: string): string {
  return join(paths.agents, instanceId);
}

export async function writeCredential(paths: CommPaths, instanceId: string, data: unknown): Promise<string> {
  const path = credentialPath(paths, instanceId);
  await ensureDir(dirname(path));
  if (instanceId !== "orchestrator") await ensureDir(join(paths.agents, instanceId, "notifications"));
  await atomicWriteFile(path, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
  return path;
}
