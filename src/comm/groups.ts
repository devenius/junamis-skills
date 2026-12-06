// Groups: bounded objectives with the orchestrator plus explicitly assigned
// agents. Only the orchestrator creates or mutates them. Membership never
// activates an agent.

import { nowIso } from "../orchestrator/time.js";
import { ConflictError, InvalidInputError, NotMemberError, NotFoundError, UnauthorizedError } from "./errors.js";
import { makeId } from "./ids.js";
import { enqueueMarkerRemoval } from "./delivery.js";
import type { CommPaths } from "./paths.js";
import type { CommIdentity, GroupStatus, GroupView } from "../types/comm.js";
import { ORCHESTRATOR_AGENT_ID } from "../types/comm.js";
import type { CommStore } from "./store.js";

export interface GroupRow {
  readonly group_id: string;
  readonly project_id: string;
  readonly name: string;
  readonly purpose: string | null;
  readonly status: GroupStatus;
  readonly next_sequence: number;
  readonly created_by: string;
  readonly created_at: string;
  readonly updated_at: string;
}

const NAME_PATTERN = /^[a-z0-9][a-z0-9._-]{1,63}$/;
const AGENT_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;

export function requireOrchestrator(identity: CommIdentity): void {
  if (identity.role !== "orchestrator") {
    throw new UnauthorizedError("only the orchestrator may perform this operation");
  }
}

export function ensureAgentRow(store: CommStore, agentId: string): void {
  if (!AGENT_PATTERN.test(agentId)) throw new InvalidInputError(`invalid agent id ${agentId}`);
  store.run(
    "INSERT OR IGNORE INTO agents (agent_id, project_id, role, enabled, created_at) VALUES (?, ?, ?, 1, ?)",
    agentId,
    store.projectId,
    agentId,
    nowIso(),
  );
}

export function memberAgents(store: CommStore, groupId: string): string[] {
  const rows = store.all<{ agent_id: string }>(
    "SELECT agent_id FROM group_members WHERE group_id = ? AND removed_at IS NULL ORDER BY added_at, agent_id",
    groupId,
  );
  return rows.map((row) => row.agent_id);
}

export function isMember(store: CommStore, groupId: string, agentId: string): boolean {
  if (agentId === ORCHESTRATOR_AGENT_ID) return true;
  const row = store.get<{ agent_id: string }>(
    "SELECT agent_id FROM group_members WHERE group_id = ? AND agent_id = ? AND removed_at IS NULL",
    groupId,
    agentId,
  );
  return row !== null;
}

/** Resolve a group by id or by project-unique name, then enforce access. */
export function requireGroup(store: CommStore, ref: string, identity: CommIdentity): GroupRow {
  const row =
    store.get<GroupRow>("SELECT * FROM groups WHERE group_id = ? AND project_id = ?", ref, store.projectId) ??
    store.get<GroupRow>("SELECT * FROM groups WHERE name = ? AND project_id = ?", ref, store.projectId);
  if (!row) throw new NotFoundError(`unknown group ${ref}`);
  if (identity.role !== "orchestrator" && !isMember(store, row.group_id, identity.agentId)) {
    throw new NotMemberError(`agent ${identity.agentId} is not a member of ${row.name}`);
  }
  return row;
}

export function requireWritableGroup(store: CommStore, ref: string, identity: CommIdentity): GroupRow {
  const group = requireGroup(store, ref, identity);
  if (group.status === "closed") throw new ConflictError(`group ${group.name} is closed`);
  if (group.status === "archived") throw new ConflictError(`group ${group.name} is archived`);
  return group;
}

export interface CreateGroupInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly name: string;
  readonly description?: string | undefined;
  readonly members: readonly string[];
}

export function createGroup({ store, identity, name, description, members }: CreateGroupInput): GroupView {
  requireOrchestrator(identity);
  if (!NAME_PATTERN.test(name)) {
    throw new InvalidInputError("group name must be 2-64 characters of a-z, 0-9, dot, underscore, or dash");
  }
  const unique = [...new Set(members.map((member) => member.trim()).filter((member) => member.length > 0))];
  for (const member of unique) {
    if (member === ORCHESTRATOR_AGENT_ID) continue;
    if (!AGENT_PATTERN.test(member)) throw new InvalidInputError(`invalid member id ${member}`);
  }
  const at = nowIso();
  const groupId = makeId("grp");
  store.tx(() => {
    const existing = store.get<{ group_id: string }>(
      "SELECT group_id FROM groups WHERE project_id = ? AND name = ?",
      store.projectId,
      name,
    );
    if (existing) throw new ConflictError(`group name ${name} already exists`);
    store.run(
      "INSERT INTO groups (group_id, project_id, name, purpose, status, next_sequence, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, 'active', 1, ?, ?, ?)",
      groupId,
      store.projectId,
      name,
      description ?? null,
      identity.agentId,
      at,
      at,
    );
    store.run(
      "INSERT INTO group_members (group_id, agent_id, added_by, added_at, removed_at) VALUES (?, ?, ?, ?, NULL)",
      groupId,
      ORCHESTRATOR_AGENT_ID,
      identity.agentId,
      at,
    );
    for (const member of unique) {
      if (member === ORCHESTRATOR_AGENT_ID) continue;
      ensureAgentRow(store, member);
      store.run(
        "INSERT INTO group_members (group_id, agent_id, added_by, added_at, removed_at) VALUES (?, ?, ?, ?, NULL)",
        groupId,
        member,
        identity.agentId,
        at,
      );
    }
    store.audit("group_created", { groupId, name, members: unique }, identity);
  });
  return groupView(store, groupId);
}

export function groupView(store: CommStore, groupId: string): GroupView {
  const row = store.get<GroupRow>("SELECT * FROM groups WHERE group_id = ?", groupId);
  if (!row) throw new NotFoundError(`unknown group ${groupId}`);
  return {
    groupId: row.group_id,
    name: row.name,
    purpose: row.purpose,
    status: row.status,
    members: memberAgents(store, row.group_id),
    nextSequence: row.next_sequence,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function listGroups(store: CommStore, identity: CommIdentity, includeArchived: boolean): GroupView[] {
  const rows =
    identity.role === "orchestrator"
      ? store.all<GroupRow>("SELECT * FROM groups WHERE project_id = ? ORDER BY created_at", store.projectId)
      : store.all<GroupRow>(
          `SELECT g.* FROM groups g
             JOIN group_members m ON m.group_id = g.group_id
            WHERE g.project_id = ? AND m.agent_id = ? AND m.removed_at IS NULL
            ORDER BY g.created_at`,
          store.projectId,
          identity.agentId,
        );
  return rows
    .filter((row) => includeArchived || row.status !== "archived")
    .map((row) => groupView(store, row.group_id));
}

export interface MutateMembersInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly identity: CommIdentity;
  readonly groupRef: string;
  readonly members: readonly string[];
}

export async function addMembers({ store, identity, groupRef, members }: MutateMembersInput): Promise<GroupView> {
  requireOrchestrator(identity);
  const group = requireGroup(store, groupRef, identity);
  if (group.status !== "active") throw new ConflictError(`group ${group.name} is ${group.status}`);
  const at = nowIso();
  store.tx(() => {
    for (const member of members) {
      if (!AGENT_PATTERN.test(member)) throw new InvalidInputError(`invalid member id ${member}`);
      if (member === ORCHESTRATOR_AGENT_ID) continue;
      ensureAgentRow(store, member);
      const existing = store.get<{ removed_at: string | null }>(
        "SELECT removed_at FROM group_members WHERE group_id = ? AND agent_id = ?",
        group.group_id,
        member,
      );
      if (existing) {
        store.run(
          "UPDATE group_members SET removed_at = NULL, added_at = ?, added_by = ? WHERE group_id = ? AND agent_id = ?",
          at,
          identity.agentId,
          group.group_id,
          member,
        );
      } else {
        store.run(
          "INSERT INTO group_members (group_id, agent_id, added_by, added_at, removed_at) VALUES (?, ?, ?, ?, NULL)",
          group.group_id,
          member,
          identity.agentId,
          at,
        );
      }
    }
    store.run("UPDATE groups SET updated_at = ? WHERE group_id = ?", at, group.group_id);
    store.audit("group_members_added", { groupId: group.group_id, members }, identity);
  });
  return groupView(store, group.group_id);
}

export async function removeMembers({ store, paths, identity, groupRef, members }: MutateMembersInput): Promise<GroupView> {
  requireOrchestrator(identity);
  const group = requireGroup(store, groupRef, identity);
  const at = nowIso();
  const pendingRemovals: { instanceId: string; messageId: string }[] = [];
  store.tx(() => {
    for (const member of members) {
      if (member === ORCHESTRATOR_AGENT_ID) {
        throw new ConflictError("the orchestrator cannot be removed from a group");
      }
      store.run(
        "UPDATE group_members SET removed_at = ? WHERE group_id = ? AND agent_id = ? AND removed_at IS NULL",
        at,
        group.group_id,
        member,
      );
      const deliveries = store.all<{ delivery_id: string; message_id: string; instance_id: string | null }>(
        `SELECT d.delivery_id, d.message_id, d.instance_id
           FROM deliveries d JOIN messages m ON m.message_id = d.message_id
          WHERE m.group_id = ? AND d.recipient_agent_id = ? AND d.state IN ('deferred','pending','delivered','processing')`,
        group.group_id,
        member,
      );
      for (const delivery of deliveries) {
        store.run("UPDATE deliveries SET state = 'cancelled', updated_at = ? WHERE delivery_id = ?", at, delivery.delivery_id);
        if (delivery.instance_id) pendingRemovals.push({ instanceId: delivery.instance_id, messageId: delivery.message_id });
      }
    }
    store.run("UPDATE groups SET updated_at = ? WHERE group_id = ?", at, group.group_id);
    store.audit("group_members_removed", { groupId: group.group_id, members }, identity);
  });
  for (const removal of pendingRemovals) {
    await enqueueMarkerRemoval(store, paths, removal.instanceId, removal.messageId);
  }
  return groupView(store, group.group_id);
}

export function setGroupStatus(
  store: CommStore,
  identity: CommIdentity,
  groupRef: string,
  status: GroupStatus,
): GroupView {
  requireOrchestrator(identity);
  const group = requireGroup(store, groupRef, identity);
  const allowed: Readonly<Record<GroupStatus, readonly GroupStatus[]>> = {
    active: ["closed", "archived"],
    closed: ["archived", "active"],
    archived: ["active"],
  };
  if (!allowed[group.status].includes(status)) {
    throw new ConflictError(`group ${group.name} cannot move from ${group.status} to ${status}`);
  }
  store.tx(() => {
    store.run("UPDATE groups SET status = ?, updated_at = ? WHERE group_id = ?", status, nowIso(), group.group_id);
    store.audit("group_status", { groupId: group.group_id, status }, identity);
  });
  return groupView(store, group.group_id);
}
