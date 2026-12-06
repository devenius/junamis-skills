// Identity: credentials in, `CommIdentity` out.
//
// The CLI never accepts a sender id. A caller proves who it is with a token:
// the token hash selects exactly one agent and instance row. `JUN_COMM_INSTANCE`
// only chooses which credential file to read; the token inside it is the
// authority.

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { hostname } from "node:os";
import { existsSync, readFileSync } from "node:fs";
import { readText } from "../orchestrator/fsx.js";
import { nowIso } from "../orchestrator/time.js";
import { isRecord } from "../types/guards.js";
import { UnauthorizedError } from "./errors.js";
import { makeId } from "./ids.js";
import { credentialPath, writeCredential } from "./paths.js";
import type { CommPaths } from "./paths.js";
import type { CommStore } from "./store.js";
import type { CommIdentity, IdentityRole } from "../types/comm.js";
import { ORCHESTRATOR_AGENT_ID, ORCHESTRATOR_INSTANCE_ID } from "../types/comm.js";

export interface CredentialFile {
  readonly instanceId: string;
  readonly agentId: string;
  readonly role: IdentityRole;
  readonly token: string;
  readonly createdAt: string;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function newToken(): string {
  return randomBytes(32).toString("hex");
}

export interface TokenRow {
  readonly token_hash: string;
  readonly role: IdentityRole;
  readonly agent_id: string;
  readonly instance_id: string;
  readonly revoked_at: string | null;
}

/** True when both strings are the same length and content, in constant time. */
export function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

export function resolveToken(store: CommStore, token: string): CommIdentity {
  const hash = hashToken(token);
  const row = store.get<TokenRow>(
    "SELECT token_hash, role, agent_id, instance_id, revoked_at FROM tokens WHERE token_hash = ?",
    hash,
  );
  if (!row || row.revoked_at !== null) {
    throw new UnauthorizedError("credential is unknown or revoked");
  }
  return {
    role: row.role,
    agentId: row.agent_id,
    instanceId: row.instance_id,
    tokenHash: row.token_hash,
  };
}

export interface ResolveInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly env: NodeJS.ProcessEnv | Record<string, string | undefined>;
}

function credentialFromFile(path: string): CredentialFile | null {
  if (!existsSync(path)) return null;
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
    if (!isRecord(parsed)) return null;
    const token = parsed["token"];
    const instanceId = parsed["instanceId"];
    const agentId = parsed["agentId"];
    const role = parsed["role"];
    if (typeof token !== "string" || typeof instanceId !== "string" || typeof agentId !== "string") return null;
    if (role !== "agent" && role !== "orchestrator") return null;
    return {
      instanceId,
      agentId,
      role,
      token,
      createdAt: typeof parsed["createdAt"] === "string" ? parsed["createdAt"] : nowIso(),
    };
  } catch {
    return null;
  }
}

/** Resolve the caller from the environment, then the credential files. */
export function resolveIdentity({ store, paths, env }: ResolveInput): CommIdentity {
  const explicit = env["JUN_COMM_TOKEN"];
  if (typeof explicit === "string" && explicit.trim().length > 0) {
    return resolveToken(store, explicit.trim());
  }

  const instance = env["JUN_COMM_INSTANCE"];
  if (typeof instance === "string" && instance.trim().length > 0) {
    const credential = credentialFromFile(credentialPath(paths, instance.trim()));
    if (credential) return resolveToken(store, credential.token);
    throw new UnauthorizedError(`no credential for instance ${instance.trim()}`);
  }

  const orchestrator = credentialFromFile(credentialPath(paths, ORCHESTRATOR_INSTANCE_ID));
  if (orchestrator) return resolveToken(store, orchestrator.token);

  throw new UnauthorizedError(
    "no credential found; run `junamis-comm init` as the project owner or set JUN_COMM_TOKEN",
  );
}

export interface RegisterOrchestratorInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
}

/** Create the orchestrator agent, instance, and token if they do not exist. */
export async function ensureOrchestrator({ store, paths }: RegisterOrchestratorInput): Promise<CredentialFile | null> {
  const existing = store.get<{ token_hash: string; role: IdentityRole }>(
    "SELECT token_hash, role FROM tokens WHERE agent_id = ? AND revoked_at IS NULL LIMIT 1",
    ORCHESTRATOR_AGENT_ID,
  );
  if (existing) return null;

  const at = nowIso();
  const token = newToken();
  const hash = hashToken(token);
  store.tx(() => {
    store.run(
      "INSERT OR IGNORE INTO agents (agent_id, project_id, role, enabled, created_at) VALUES (?, ?, ?, 1, ?)",
      ORCHESTRATOR_AGENT_ID,
      store.projectId,
      ORCHESTRATOR_AGENT_ID,
      at,
    );
    store.run(
      "INSERT OR IGNORE INTO instances (instance_id, agent_id, pid, host, started_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)",
      ORCHESTRATOR_INSTANCE_ID,
      ORCHESTRATOR_AGENT_ID,
      process.pid,
      hostname(),
      at,
      at,
    );
    store.run(
      "INSERT INTO tokens (token_hash, role, agent_id, instance_id, created_at, revoked_at) VALUES (?, 'orchestrator', ?, ?, ?, NULL)",
      hash,
      ORCHESTRATOR_AGENT_ID,
      ORCHESTRATOR_INSTANCE_ID,
      at,
    );
    store.audit("orchestrator_registered", { instanceId: ORCHESTRATOR_INSTANCE_ID }, {
      agentId: ORCHESTRATOR_AGENT_ID,
      instanceId: ORCHESTRATOR_INSTANCE_ID,
    });
  });

  const credential: CredentialFile = {
    instanceId: ORCHESTRATOR_INSTANCE_ID,
    agentId: ORCHESTRATOR_AGENT_ID,
    role: "orchestrator",
    token,
    createdAt: at,
  };
  await writeCredential(paths, ORCHESTRATOR_INSTANCE_ID, credential);
  return credential;
}

export interface RegisterAgentInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly agentId: string;
  readonly instanceId?: string | undefined;
  readonly pid?: number | undefined;
}

export interface RegisteredAgent {
  readonly agentId: string;
  readonly instanceId: string;
  readonly token: string;
  readonly credentialPath: string;
}

/** Register a logical agent and one running instance, minting its token. */
export async function registerAgent({
  store,
  paths,
  agentId,
  instanceId,
  pid,
}: RegisterAgentInput): Promise<RegisteredAgent> {
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(agentId)) {
    throw new UnauthorizedError(`invalid agent id ${agentId}`);
  }
  const id = instanceId ?? makeId("ins");
  if (!/^ins_[0-9A-Z]{26}$/.test(id)) {
    throw new UnauthorizedError(`invalid instance id ${id}`);
  }
  const at = nowIso();
  const token = newToken();
  const hash = hashToken(token);
  store.tx(() => {
    store.run(
      "INSERT OR IGNORE INTO agents (agent_id, project_id, role, enabled, created_at) VALUES (?, ?, ?, 1, ?)",
      agentId,
      store.projectId,
      agentId,
      at,
    );
    store.run(
      "INSERT OR REPLACE INTO instances (instance_id, agent_id, pid, host, started_at, last_seen_at) VALUES (?, ?, ?, ?, ?, ?)",
      id,
      agentId,
      pid ?? process.pid,
      hostname(),
      at,
      at,
    );
    store.run(
      "INSERT INTO tokens (token_hash, role, agent_id, instance_id, created_at, revoked_at) VALUES (?, 'agent', ?, ?, ?, NULL)",
      hash,
      agentId,
      id,
      at,
    );
    store.audit("agent_registered", { agentId, instanceId: id }, { agentId, instanceId: id });
  });

  const credential: CredentialFile = { instanceId: id, agentId, role: "agent", token, createdAt: at };
  const path = await writeCredential(paths, id, credential);
  return { agentId, instanceId: id, token, credentialPath: path };
}

/** Revoke every live token for one instance. */
export function revokeInstanceTokens(store: CommStore, instanceId: string): void {
  store.run("UPDATE tokens SET revoked_at = ? WHERE instance_id = ? AND revoked_at IS NULL", nowIso(), instanceId);
}

export async function readOwnerToken(paths: CommPaths): Promise<string | null> {
  const path = credentialPath(paths, ORCHESTRATOR_INSTANCE_ID);
  const text = await readText(path);
  if (text === null) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isRecord(parsed)) return null;
    const token = parsed["token"];
    return typeof token === "string" ? token : null;
  } catch {
    return null;
  }
}
