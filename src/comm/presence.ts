// Presence, assignments, execution leases, and the explicit dispatch gate.
//
// An agent is "working" only because the orchestrator dispatched it and a lease
// is live. Nothing else - not membership, not a previous session - implies it.

import { nowIso } from "../orchestrator/time.js";
import { ConflictError, InvalidInputError, StaleLeaseError, TransitionError, UnauthorizedError } from "./errors.js";
import { makeId } from "./ids.js";
import { registerAgent } from "./identity.js";
import { clearInstanceMarkers } from "./delivery.js";
import { releaseClaimsForAssignment } from "./claims.js";
import { ensureAgentRow, isMember, requireOrchestrator } from "./groups.js";
import { messageRow, messageView } from "./view.js";
import type { CommPaths } from "./paths.js";
import type { CommIdentity, ExecutionState, PresenceView } from "../types/comm.js";
import { ORCHESTRATOR_AGENT_ID } from "../types/comm.js";
import type { CommStore } from "./store.js";

export const DEFAULT_LEASE_SECONDS = 120;
export const DEFAULT_LEASE_TTL_MS = DEFAULT_LEASE_SECONDS * 1000;

export interface ExecutionRow {
  readonly execution_id: string;
  readonly instance_id: string;
  readonly assignment_id: string | null;
  readonly state: ExecutionState;
  readonly phase: string;
  readonly lease_expires_at: string | null;
  readonly heartbeat_at: string | null;
  readonly epoch: number;
  readonly created_at: string;
  readonly updated_at: string;
  readonly finished_at: string | null;
}

interface InstanceRow {
  readonly instance_id: string;
  readonly agent_id: string;
  readonly pid: number | null;
  readonly host: string | null;
}

function isoAfter(ms: number): string {
  return new Date(Date.now() + ms).toISOString();
}

export function executionView(store: CommStore, execution: ExecutionRow, now = nowIso()): PresenceView {
  const instance = store.get<InstanceRow>("SELECT * FROM instances WHERE instance_id = ?", execution.instance_id);
  return {
    agentId: instance?.agent_id ?? "unknown",
    instanceId: execution.instance_id,
    executionId: execution.execution_id,
    assignmentId: execution.assignment_id,
    state: execution.state,
    phase: execution.phase,
    leaseExpiresAt: execution.lease_expires_at,
    heartbeatAt: execution.heartbeat_at,
    epoch: execution.epoch,
    live: execution.state === "working" && execution.lease_expires_at !== null && execution.lease_expires_at > now,
  };
}

/** The single live execution a send may notify for one logical agent. */
export function liveExecutionForAgent(
  store: CommStore,
  agentId: string,
  now = nowIso(),
): ExecutionRow | null {
  if (agentId === ORCHESTRATOR_AGENT_ID) {
    const orchestrator = store.get<ExecutionRow>(
      "SELECT * FROM executions WHERE instance_id = ? AND state = 'working' AND lease_expires_at > ? ORDER BY heartbeat_at DESC LIMIT 1",
      ORCHESTRATOR_AGENT_ID,
      now,
    );
    return orchestrator;
  }
  return store.get<ExecutionRow>(
    `SELECT e.* FROM executions e
       JOIN instances i ON i.instance_id = e.instance_id
      WHERE i.agent_id = ? AND e.state = 'working' AND e.lease_expires_at > ?
      ORDER BY e.heartbeat_at DESC LIMIT 1`,
    agentId,
    now,
  );
}

export interface DispatchInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly identity: CommIdentity;
  readonly agentId: string;
  readonly assignmentId: string;
  readonly groupId?: string | null;
  readonly phase?: string | undefined;
  readonly instanceId?: string | undefined;
  readonly ttlMs?: number | undefined;
}

export interface DispatchResult {
  readonly execution: PresenceView;
  readonly instanceId: string;
  readonly credentialPath: string | null;
}

export async function dispatch({
  store,
  paths,
  identity,
  agentId,
  assignmentId,
  groupId = null,
  phase = "implementing",
  instanceId,
  ttlMs = DEFAULT_LEASE_TTL_MS,
}: DispatchInput): Promise<DispatchResult> {
  requireOrchestrator(identity);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(assignmentId)) {
    throw new InvalidInputError(`invalid assignment id ${assignmentId}`);
  }
  if (groupId !== null) {
    const group = store.get<{ group_id: string; status: string }>(
      "SELECT group_id, status FROM groups WHERE group_id = ? OR name = ?",
      groupId,
      groupId,
    );
    if (!group) throw new ConflictError(`unknown group ${groupId}`);
    if (group.status !== "active") throw new ConflictError(`group is ${group.status}`);
    if (!isMember(store, group.group_id, agentId)) throw new ConflictError(`agent ${agentId} is not a member of the group`);
  }
  ensureAgentRow(store, agentId);

  const existingAssignment = store.get<{ assignment_id: string; agent_id: string; status: string }>(
    "SELECT assignment_id, agent_id, status FROM assignments WHERE assignment_id = ?",
    assignmentId,
  );
  if (existingAssignment && existingAssignment.agent_id !== agentId) {
    throw new ConflictError(`assignment ${assignmentId} belongs to ${existingAssignment.agent_id}`);
  }
  if (existingAssignment && existingAssignment.status === "completed") {
    throw new TransitionError(`assignment ${assignmentId} is already completed`);
  }

  let instance = instanceId
    ? store.get<InstanceRow>("SELECT * FROM instances WHERE instance_id = ?", instanceId)
    : store.get<InstanceRow>(
        "SELECT * FROM instances WHERE agent_id = ? ORDER BY last_seen_at DESC LIMIT 1",
        agentId,
      );

  let credentialPath: string | null = null;
  if (!instance) {
    if (instanceId) throw new ConflictError(`unknown instance ${instanceId}`);
    const registered = await registerAgent({ store, paths, agentId });
    credentialPath = registered.credentialPath;
    instance = store.get<InstanceRow>("SELECT * FROM instances WHERE instance_id = ?", registered.instanceId);
    if (!instance) throw new ConflictError("instance registration failed");
  } else if (instance.agent_id !== agentId) {
    throw new ConflictError(`instance ${instance.instance_id} belongs to ${instance.agent_id}`);
  }

  const at = nowIso();
  const lease = isoAfter(ttlMs);
  const execution = store.tx(() => {
    store.run(
      `INSERT INTO assignments (assignment_id, project_id, group_id, agent_id, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'working', ?, ?)
       ON CONFLICT(assignment_id) DO UPDATE SET status = 'working', updated_at = excluded.updated_at,
         group_id = COALESCE(excluded.group_id, assignments.group_id), agent_id = excluded.agent_id`,
      assignmentId,
      store.projectId,
      groupId,
      agentId,
      at,
      at,
    );
    store.run(
      "UPDATE instances SET last_seen_at = ? WHERE instance_id = ?",
      at,
      instance.instance_id,
    );

    const active = store.get<ExecutionRow>(
      "SELECT * FROM executions WHERE instance_id = ? AND state IN ('working','suspended') AND assignment_id = ? ORDER BY updated_at DESC LIMIT 1",
      instance.instance_id,
      assignmentId,
    );
    if (active) {
      store.run(
        "UPDATE executions SET state = 'working', phase = ?, lease_expires_at = ?, heartbeat_at = ?, epoch = epoch + 1, updated_at = ? WHERE execution_id = ?",
        phase,
        lease,
        at,
        at,
        active.execution_id,
      );
      store.audit("execution_resumed", { executionId: active.execution_id, assignmentId }, identity);
    } else {
      const executionId = makeId("exe");
      store.run(
        `INSERT INTO executions (execution_id, instance_id, assignment_id, state, phase, lease_expires_at, heartbeat_at, epoch, created_at, updated_at, finished_at)
         VALUES (?, ?, ?, 'working', ?, ?, ?, 1, ?, ?, NULL)`,
        executionId,
        instance.instance_id,
        assignmentId,
        phase,
        lease,
        at,
        at,
        at,
      );
      store.audit("execution_dispatched", { executionId, assignmentId, agentId, instanceId: instance.instance_id }, identity);
    }
    const row = store.get<ExecutionRow>(
      "SELECT * FROM executions WHERE instance_id = ? AND assignment_id = ? ORDER BY updated_at DESC LIMIT 1",
      instance.instance_id,
      assignmentId,
    );
    if (!row) throw new ConflictError("execution was not created");
    return row;
  });

  const dispatchBatch = buildBacklog(store, execution.execution_id);
  store.audit("dispatch_backlog", { executionId: execution.execution_id, messages: dispatchBatch.length }, identity);
  return { execution: executionView(store, execution), instanceId: instance.instance_id, credentialPath };
}

export interface BacklogMessage {
  readonly message: ReturnType<typeof messageView>;
  readonly deliveryState: string;
}

/** Bounded, assignment-relevant catch-up: required responses first, then unread. */
export function buildBacklog(store: CommStore, executionId: string, limit = 50): BacklogMessage[] {
  const execution = store.get<ExecutionRow>("SELECT * FROM executions WHERE execution_id = ?", executionId);
  if (!execution) return [];
  const instance = store.get<InstanceRow>("SELECT * FROM instances WHERE instance_id = ?", execution.instance_id);
  if (!instance) return [];
  const rows = store.all<{ message_id: string; state: string; requires_response: number }>(
    `SELECT d.message_id, d.state, m.requires_response
       FROM deliveries d JOIN messages m ON m.message_id = d.message_id
      WHERE d.recipient_agent_id = ?
        AND d.state IN ('deferred','pending','delivered','processing')
      ORDER BY m.requires_response DESC, CASE m.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, m.created_at
      LIMIT ?`,
    instance.agent_id,
    limit,
  );
  const out: BacklogMessage[] = [];
  for (const row of rows) {
    const message = messageRow(store, row.message_id);
    if (!message) continue;
    out.push({ message: messageView(store, message), deliveryState: row.state });
  }
  return out;
}

export interface ResumeInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly agentId: string;
  readonly assignmentId: string;
  readonly ttlMs?: number | undefined;
}

export function resume({ store, identity, agentId, assignmentId, ttlMs = DEFAULT_LEASE_TTL_MS }: ResumeInput): {
  readonly execution: PresenceView;
  readonly backlog: readonly BacklogMessage[];
} {
  requireOrchestrator(identity);
  const at = nowIso();
  const execution = store.tx(() => {
    const row = store.get<ExecutionRow>(
      `SELECT e.* FROM executions e JOIN instances i ON i.instance_id = e.instance_id
        WHERE i.agent_id = ? AND e.assignment_id = ?
        ORDER BY e.updated_at DESC LIMIT 1`,
      agentId,
      assignmentId,
    );
    if (!row) throw new ConflictError(`no execution for ${agentId}/${assignmentId}`);
    if (row.state === "working" && row.lease_expires_at !== null && row.lease_expires_at > at) {
      throw new TransitionError("execution is already working");
    }
    store.run(
      "UPDATE executions SET state = 'working', phase = 'implementing', lease_expires_at = ?, heartbeat_at = ?, epoch = epoch + 1, updated_at = ?, finished_at = NULL WHERE execution_id = ?",
      isoAfter(ttlMs),
      at,
      at,
      row.execution_id,
    );
    store.run("UPDATE assignments SET status = 'working', updated_at = ? WHERE assignment_id = ?", at, assignmentId);
    store.run("UPDATE instances SET last_seen_at = ? WHERE instance_id = ?", at, row.instance_id);
    store.audit("execution_resumed", { executionId: row.execution_id, assignmentId }, identity);
    const updated = store.get<ExecutionRow>("SELECT * FROM executions WHERE execution_id = ?", row.execution_id);
    if (!updated) throw new ConflictError("execution disappeared");
    return updated;
  });
  return { execution: executionView(store, execution), backlog: buildBacklog(store, execution.execution_id) };
}

export interface HeartbeatInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly ttlMs?: number | undefined;
}

export function heartbeat({ store, identity, ttlMs = DEFAULT_LEASE_TTL_MS }: HeartbeatInput): PresenceView {
  if (identity.role === "orchestrator") {
    const at = nowIso();
    const row = store.get<ExecutionRow>(
      "SELECT * FROM executions WHERE instance_id = ? AND state = 'working' ORDER BY updated_at DESC LIMIT 1",
      identity.instanceId,
    );
    if (!row) throw new StaleLeaseError("no active orchestrator execution");
    store.run(
      "UPDATE executions SET lease_expires_at = ?, heartbeat_at = ?, updated_at = ? WHERE execution_id = ?",
      isoAfter(ttlMs),
      at,
      at,
      row.execution_id,
    );
    const updated = store.get<ExecutionRow>("SELECT * FROM executions WHERE execution_id = ?", row.execution_id);
    if (!updated) throw new StaleLeaseError("execution disappeared");
    return executionView(store, updated);
  }

  const at = nowIso();
  const row = store.get<ExecutionRow>(
    "SELECT * FROM executions WHERE instance_id = ? AND state = 'working' ORDER BY updated_at DESC LIMIT 1",
    identity.instanceId,
  );
  if (!row) throw new StaleLeaseError("no active execution for this instance");
  if (row.lease_expires_at !== null && row.lease_expires_at <= at) {
    throw new StaleLeaseError("execution lease already expired; the orchestrator must resume it");
  }
  store.run(
    "UPDATE executions SET lease_expires_at = ?, heartbeat_at = ?, updated_at = ? WHERE execution_id = ?",
    isoAfter(ttlMs),
    at,
    at,
    row.execution_id,
  );
  store.run("UPDATE instances SET last_seen_at = ? WHERE instance_id = ?", at, identity.instanceId);
  const updated = store.get<ExecutionRow>("SELECT * FROM executions WHERE execution_id = ?", row.execution_id);
  if (!updated) throw new StaleLeaseError("execution disappeared");
  return executionView(store, updated);
}

export interface FinishInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly identity: CommIdentity;
  readonly assignmentId: string;
  readonly outcome: string;
  readonly reportPath?: string | undefined;
  readonly phase?: string | undefined;
}

export interface FinishResult {
  readonly ok: true;
  readonly assignmentState: "completed";
  readonly executionState: ExecutionState;
  readonly deduplicated: boolean;
}

/** Final report plus, when nothing else is active, the offline transition. */
export async function finish({
  store,
  paths,
  identity,
  assignmentId,
  outcome,
  reportPath,
  phase = "completed",
}: FinishInput): Promise<FinishResult> {
  const assignment = store.get<{ assignment_id: string; agent_id: string; status: string }>(
    "SELECT assignment_id, agent_id, status FROM assignments WHERE assignment_id = ?",
    assignmentId,
  );
  if (!assignment) throw new ConflictError(`unknown assignment ${assignmentId}`);
  if (identity.role !== "orchestrator" && assignment.agent_id !== identity.agentId) {
    throw new UnauthorizedError("an agent may only finish its own assignment");
  }
  if (assignment.status === "completed") {
    const stateRow = store.get<ExecutionRow>(
      `SELECT e.* FROM executions e JOIN instances i ON i.instance_id = e.instance_id
        WHERE i.agent_id = ? AND e.assignment_id = ? ORDER BY e.updated_at DESC LIMIT 1`,
      assignment.agent_id,
      assignmentId,
    );
    return { ok: true, assignmentState: "completed", executionState: stateRow?.state ?? "offline", deduplicated: true };
  }

  const at = nowIso();
  const report = {
    assignmentId,
    outcome,
    phase,
    agentId: assignment.agent_id,
    reporter: identity.agentId,
    reportPath: reportPath ?? null,
    finishedAt: at,
  };

  const instanceIds = store.tx(() => {
    store.run("UPDATE assignments SET status = 'completed', updated_at = ? WHERE assignment_id = ?", at, assignmentId);
    releaseClaimsForAssignment(store, assignmentId);
    store.run("INSERT INTO handoff_entries (entry_id, kind, payload_json, status, created_at, updated_at) VALUES (?, 'agent_report', ?, 'recorded', ?, ?)", makeId("ho"), JSON.stringify(report), at, at);
    const executions = store.all<ExecutionRow>(
      `SELECT e.* FROM executions e JOIN instances i ON i.instance_id = e.instance_id
        WHERE i.agent_id = ? AND (e.assignment_id = ? OR e.state = 'working')`,
      assignment.agent_id,
      assignmentId,
    );
    const affected: string[] = [];
    for (const execution of executions) {
      store.run(
        "UPDATE executions SET epoch = epoch + 1, updated_at = ? WHERE execution_id = ?",
        at,
        execution.execution_id,
      );
      affected.push(execution.instance_id);
    }
    for (const execution of executions) {
      const otherActive = store.get<ExecutionRow>(
        "SELECT * FROM executions WHERE instance_id = ? AND state = 'working' AND assignment_id <> ? AND lease_expires_at > ?",
        execution.instance_id,
        assignmentId,
        at,
      );
      if (otherActive) continue;
      store.run(
        "UPDATE executions SET state = 'offline', phase = ?, lease_expires_at = NULL, heartbeat_at = ?, finished_at = ?, updated_at = ? WHERE execution_id = ?",
        phase,
        at,
        at,
        at,
        execution.execution_id,
      );
    }
    store.audit("assignment_finished", report, identity);
    return [...new Set(affected)];
  });

  for (const instanceId of instanceIds) {
    const execution = store.get<ExecutionRow>(
      "SELECT * FROM executions WHERE instance_id = ? ORDER BY updated_at DESC LIMIT 1",
      instanceId,
    );
    if (execution && execution.state !== "working") await clearInstanceMarkers(store, paths, instanceId);
  }

  const finalState = store.get<ExecutionRow>(
    `SELECT e.* FROM executions e JOIN instances i ON i.instance_id = e.instance_id
      WHERE i.agent_id = ? ORDER BY e.updated_at DESC LIMIT 1`,
    assignment.agent_id,
  );
  return {
    ok: true,
    assignmentState: "completed",
    executionState: finalState?.state ?? "offline",
    deduplicated: false,
  };
}

export interface StopInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly identity: CommIdentity;
  readonly agentId: string;
  readonly nextState: "suspended" | "offline";
  readonly assignmentId?: string | undefined;
}

export async function stop({ store, paths, identity, agentId, nextState, assignmentId }: StopInput): Promise<PresenceView> {
  if (identity.role !== "orchestrator" && identity.agentId !== agentId) {
    throw new UnauthorizedError("only the orchestrator or the agent itself may stop an execution");
  }
  const at = nowIso();
  const rows = store.all<ExecutionRow>(
    `SELECT e.* FROM executions e JOIN instances i ON i.instance_id = e.instance_id
      WHERE i.agent_id = ? AND e.state IN ('working','suspended')
        ${assignmentId ? "AND e.assignment_id = ?" : ""}`,
    ...(assignmentId ? [agentId, assignmentId] : [agentId]),
  );
  if (rows.length === 0) throw new ConflictError(`no active execution for ${agentId}`);
  store.tx(() => {
    for (const row of rows) {
      store.run(
        "UPDATE executions SET state = ?, phase = ?, lease_expires_at = NULL, heartbeat_at = ?, epoch = epoch + 1, updated_at = ?, finished_at = ? WHERE execution_id = ?",
        nextState,
        nextState,
        at,
        at,
        nextState === "offline" ? at : null,
        row.execution_id,
      );
    }
    if (assignmentId) {
      store.run("UPDATE assignments SET status = ?, updated_at = ? WHERE assignment_id = ?", nextState === "offline" ? "cancelled" : "suspended", at, assignmentId);
    }
    store.audit("execution_stopped", { agentId, nextState, assignmentId: assignmentId ?? null }, identity);
  });
  for (const instanceId of new Set(rows.map((row) => row.instance_id))) {
    await clearInstanceMarkers(store, paths, instanceId);
  }
  const updated = store.get<ExecutionRow>(
    `SELECT e.* FROM executions e JOIN instances i ON i.instance_id = e.instance_id
      WHERE i.agent_id = ? ORDER BY e.updated_at DESC LIMIT 1`,
    agentId,
  );
  if (!updated) throw new ConflictError("execution disappeared");
  return executionView(store, updated);
}

/** List presence rows; the orchestrator sees every agent, an agent sees itself. */
export function listPresence(store: CommStore, identity: CommIdentity): PresenceView[] {
  const executions =
    identity.role === "orchestrator"
      ? store.all<ExecutionRow>("SELECT * FROM executions ORDER BY updated_at DESC")
      : store.all<ExecutionRow>(
          `SELECT e.* FROM executions e JOIN instances i ON i.instance_id = e.instance_id
            WHERE i.agent_id = ? ORDER BY e.updated_at DESC`,
          identity.agentId,
        );
  const seen = new Set<string>();
  const out: PresenceView[] = [];
  for (const execution of executions) {
    const view = executionView(store, execution);
    if (seen.has(view.instanceId)) continue;
    seen.add(view.instanceId);
    out.push(view);
  }
  return out;
}

/** Expire leases that are past their deadline, recording the unexpected end. */
export function expireStaleExecutions(store: CommStore, now = nowIso()): number {
  const stale = store.all<ExecutionRow>(
    "SELECT * FROM executions WHERE state = 'working' AND (lease_expires_at IS NULL OR lease_expires_at <= ?)",
    now,
  );
  for (const row of stale) {
    store.run(
      "UPDATE executions SET state = 'failed', phase = 'failed', epoch = epoch + 1, updated_at = ? WHERE execution_id = ?",
      now,
      row.execution_id,
    );
    store.audit("execution_expired", { executionId: row.execution_id, assignmentId: row.assignment_id });
  }
  return stale.length;
}

export interface OrchestratorPresenceInput {
  readonly store: CommStore;
  readonly ttlMs?: number | undefined;
}

/** The orchestrator registers its own working execution when it starts a run. */
export function startOrchestratorPresence({ store, ttlMs = DEFAULT_LEASE_TTL_MS }: OrchestratorPresenceInput): PresenceView {
  const at = nowIso();
  const row = store.tx(() => {
    store.run(
      "INSERT OR IGNORE INTO agents (agent_id, project_id, role, enabled, created_at) VALUES (?, ?, 'orchestrator', 1, ?)",
      ORCHESTRATOR_AGENT_ID,
      store.projectId,
      at,
    );
    store.run(
      "INSERT OR IGNORE INTO instances (instance_id, agent_id, pid, host, started_at, last_seen_at) VALUES (?, ?, NULL, NULL, ?, ?)",
      "orchestrator",
      ORCHESTRATOR_AGENT_ID,
      at,
      at,
    );
    const active = store.get<ExecutionRow>(
      "SELECT * FROM executions WHERE instance_id = 'orchestrator' AND state = 'working' ORDER BY updated_at DESC LIMIT 1",
    );
    if (active) {
      store.run(
        "UPDATE executions SET lease_expires_at = ?, heartbeat_at = ?, updated_at = ? WHERE execution_id = ?",
        isoAfter(ttlMs),
        at,
        at,
        active.execution_id,
      );
      return active;
    }
    const executionId = makeId("exe");
    store.run(
      `INSERT INTO executions (execution_id, instance_id, assignment_id, state, phase, lease_expires_at, heartbeat_at, epoch, created_at, updated_at, finished_at)
       VALUES (?, 'orchestrator', NULL, 'working', 'coordinating', ?, ?, 1, ?, ?, NULL)`,
      executionId,
      isoAfter(ttlMs),
      at,
      at,
      at,
    );
    return store.get<ExecutionRow>("SELECT * FROM executions WHERE execution_id = ?", executionId);
  });
  if (!row) throw new ConflictError("orchestrator presence could not be created");
  return executionView(store, row);
}
