// Advisory resource claims.
//
// A claim says "I am about to touch this shared resource". It is coordination
// data, not an enforced lock; the sandbox and the write layer remain the real
// boundary. Conflict output names the resource and its owner, never another
// group's private content.

import { posix } from "node:path";
import { nowIso } from "../orchestrator/time.js";
import { ConflictError, InvalidInputError, NotFoundError, UnauthorizedError } from "./errors.js";
import { makeId } from "./ids.js";
import type { ClaimMode, ClaimStatus, ClaimView, CommIdentity } from "../types/comm.js";
import type { CommStore } from "./store.js";

interface ClaimRow {
  readonly claim_id: string;
  readonly project_id: string;
  readonly resource_key: string;
  readonly owner_agent_id: string;
  readonly assignment_id: string | null;
  readonly mode: ClaimMode;
  readonly purpose: string;
  readonly status: ClaimStatus;
  readonly lease_expires_at: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export const DEFAULT_CLAIM_TTL_MS = 30 * 60 * 1000;

/** Normalize a resource key to a POSIX-relative path or a `prefix:name` token. */
export function normalizeResource(raw: string): string {
  const value = raw.trim();
  if (value.length === 0) throw new InvalidInputError("a resource key is required");
  if (/^(pkg|schema|config|contract|api|db|table|service|queue):[A-Za-z0-9._/-]+$/.test(value)) {
    return value;
  }
  const cleaned = value.replace(/\\/g, "/").replace(/^\.\//, "");
  const normalized = posix.normalize(cleaned);
  if (normalized === "." || normalized === "/" || normalized.startsWith("../") || normalized === "..") {
    throw new InvalidInputError(`invalid resource key ${raw}`);
  }
  return normalized.replace(/\/$/, "");
}

function overlaps(left: string, right: string): boolean {
  if (left === right) return true;
  const leftToken = left.includes(":");
  const rightToken = right.includes(":");
  if (leftToken || rightToken) return false;
  return left.startsWith(`${right}/`) || right.startsWith(`${left}/`);
}

function view(row: ClaimRow): ClaimView {
  return {
    claimId: row.claim_id,
    resourceKey: row.resource_key,
    ownerAgentId: row.owner_agent_id,
    assignmentId: row.assignment_id,
    mode: row.mode,
    purpose: row.purpose,
    status: row.status,
    leaseExpiresAt: row.lease_expires_at,
  };
}

function expireStale(store: CommStore, now: string): void {
  store.run(
    "UPDATE claims SET status = 'expired', updated_at = ? WHERE status = 'active' AND lease_expires_at IS NOT NULL AND lease_expires_at <= ?",
    now,
    now,
  );
}

export interface ClaimInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly resource: string;
  readonly mode: ClaimMode;
  readonly purpose: string;
  readonly assignmentId?: string | undefined;
  readonly ttlMs?: number | undefined;
}

export interface ClaimConflict {
  readonly resourceKey: string;
  readonly ownerAgentId: string;
  readonly mode: ClaimMode;
}

export function claim({
  store,
  identity,
  resource,
  mode,
  purpose,
  assignmentId,
  ttlMs = DEFAULT_CLAIM_TTL_MS,
}: ClaimInput): ClaimView {
  if (purpose.trim().length === 0) throw new InvalidInputError("a claim purpose is required");
  const key = normalizeResource(resource);
  const at = nowIso();
  const lease = new Date(Date.now() + ttlMs).toISOString();

  return store.tx(() => {
    expireStale(store, at);
    const active = store.all<ClaimRow>(
      "SELECT * FROM claims WHERE project_id = ? AND status = 'active' AND owner_agent_id <> ?",
      store.projectId,
      identity.agentId,
    );
    const conflicts: ClaimConflict[] = [];
    for (const row of active) {
      if (!overlaps(key, row.resource_key)) continue;
      if (row.mode === "shared" && mode === "shared") continue;
      conflicts.push({ resourceKey: row.resource_key, ownerAgentId: row.owner_agent_id, mode: row.mode });
    }
    if (conflicts.length > 0) {
      throw new ConflictError(`resource ${key} is claimed`, { detail: { conflicts } });
    }
    const claimId = makeId("clm");
    store.run(
      `INSERT INTO claims (claim_id, project_id, resource_key, owner_agent_id, assignment_id, mode, purpose, status, lease_expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      claimId,
      store.projectId,
      key,
      identity.agentId,
      assignmentId ?? null,
      mode,
      purpose,
      lease,
      at,
      at,
    );
    store.audit("claim_created", { claimId, resource: key, mode }, identity);
    const row = store.get<ClaimRow>("SELECT * FROM claims WHERE claim_id = ?", claimId);
    if (!row) throw new ConflictError("claim was not persisted");
    return view(row);
  });
}

function ownedClaim(store: CommStore, identity: CommIdentity, claimId: string): ClaimRow {
  const row = store.get<ClaimRow>("SELECT * FROM claims WHERE claim_id = ? AND project_id = ?", claimId, store.projectId);
  if (!row) throw new NotFoundError(`unknown claim ${claimId}`);
  if (identity.role !== "orchestrator" && row.owner_agent_id !== identity.agentId) {
    throw new UnauthorizedError("only the claim owner or the orchestrator may change this claim");
  }
  return row;
}

export function renewClaim(
  store: CommStore,
  identity: CommIdentity,
  claimId: string,
  ttlMs = DEFAULT_CLAIM_TTL_MS,
): ClaimView {
  const row = ownedClaim(store, identity, claimId);
  if (row.status !== "active") throw new ConflictError(`claim is ${row.status}`);
  const at = nowIso();
  store.run(
    "UPDATE claims SET lease_expires_at = ?, updated_at = ? WHERE claim_id = ?",
    new Date(Date.now() + ttlMs).toISOString(),
    at,
    claimId,
  );
  const updated = store.get<ClaimRow>("SELECT * FROM claims WHERE claim_id = ?", claimId);
  if (!updated) throw new NotFoundError(`unknown claim ${claimId}`);
  return view(updated);
}

export function releaseClaim(store: CommStore, identity: CommIdentity, claimId: string): ClaimView {
  const row = ownedClaim(store, identity, claimId);
  if (row.status === "released") return view(row);
  const at = nowIso();
  store.run("UPDATE claims SET status = 'released', updated_at = ? WHERE claim_id = ?", at, claimId);
  store.audit("claim_released", { claimId }, identity);
  const updated = store.get<ClaimRow>("SELECT * FROM claims WHERE claim_id = ?", claimId);
  if (!updated) throw new NotFoundError(`unknown claim ${claimId}`);
  return view(updated);
}

export function listClaims(store: CommStore, identity: CommIdentity, resource?: string): ClaimView[] {
  expireStale(store, nowIso());
  const rows =
    resource !== undefined
      ? store.all<ClaimRow>(
          "SELECT * FROM claims WHERE project_id = ? AND resource_key = ? ORDER BY created_at DESC",
          store.projectId,
          normalizeResource(resource),
        )
      : store.all<ClaimRow>(
          "SELECT * FROM claims WHERE project_id = ? ORDER BY created_at DESC LIMIT 200",
          store.projectId,
        );
  if (identity.role === "orchestrator") return rows.map(view);
  return rows
    .filter((row) => row.owner_agent_id === identity.agentId || row.status === "active")
    .map(view);
}

/** Release every claim an assignment still owns. */
export function releaseClaimsForAssignment(store: CommStore, assignmentId: string): number {
  const result = store.run(
    "UPDATE claims SET status = 'released', updated_at = ? WHERE assignment_id = ? AND status = 'active'",
    nowIso(),
    assignmentId,
  );
  return result.changes;
}
