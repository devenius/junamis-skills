// Delivery: durable rows first, then the filesystem projection.
//
// A message commit and its delivery rows happen in one transaction. Marker
// files are published afterwards by a serialized reconciler that re-checks the
// delivery fence (execution id + epoch) in its own transaction. A stale worker
// therefore can never publish a marker after an offline transition.

import { join } from "node:path";
import { appendLine, atomicWriteFile, ensureDir, listDir, readText, removeFile } from "../orchestrator/fsx.js";
import { nowIso } from "../orchestrator/time.js";
import { isRecord } from "../types/guards.js";
import { makeId } from "./ids.js";
import { notificationDir } from "./paths.js";
import { messageRow, messageView } from "./view.js";
import type { CommPaths } from "./paths.js";
import type { CommStore } from "./store.js";

export interface OutboxRow {
  readonly outbox_id: string;
  readonly kind: string;
  readonly payload_json: string;
  readonly state: string;
  readonly attempts: number;
}

export interface MarkerPayload {
  readonly messageId: string;
  readonly recipientAgentId: string;
  readonly instanceId: string;
  readonly executionId: string;
  readonly epoch: number;
}

export interface RemovalPayload {
  readonly instanceId: string;
  readonly messageId: string;
}

export function markerPath(paths: CommPaths, instanceId: string, messageId: string): string {
  return join(notificationDir(paths, instanceId), `${messageId}.new`);
}

export function enqueueMarker(store: CommStore, payload: MarkerPayload): void {
  store.run(
    "INSERT INTO outbox (outbox_id, kind, payload_json, state, attempts, next_attempt_at, created_at) VALUES (?, 'marker', ?, 'pending', 0, NULL, ?)",
    makeId("out"),
    JSON.stringify(payload),
    nowIso(),
  );
}

export async function enqueueMarkerRemoval(
  store: CommStore,
  paths: CommPaths,
  instanceId: string,
  messageId: string,
): Promise<void> {
  store.run(
    "INSERT INTO outbox (outbox_id, kind, payload_json, state, attempts, next_attempt_at, created_at) VALUES (?, 'remove_marker', ?, 'pending', 0, NULL, ?)",
    makeId("out"),
    JSON.stringify({ instanceId, messageId } satisfies RemovalPayload),
    nowIso(),
  );
  await ensureDir(notificationDir(paths, instanceId));
}

interface DeliveryFenceRow {
  readonly delivery_id: string;
  readonly message_id: string;
  readonly recipient_agent_id: string;
  readonly instance_id: string | null;
  readonly state: string;
  readonly execution_id: string | null;
  readonly epoch: number | null;
  readonly group_id: string | null;
  readonly exec_state: string | null;
  readonly exec_epoch: number | null;
  readonly lease_expires_at: string | null;
}

function fenceRow(store: CommStore, messageId: string, recipientAgentId: string): DeliveryFenceRow | null {
  return store.get<DeliveryFenceRow>(
    `SELECT d.delivery_id, d.message_id, d.recipient_agent_id, d.instance_id, d.state,
            d.execution_id, d.epoch, m.group_id,
            e.state AS exec_state, e.epoch AS exec_epoch, e.lease_expires_at
       FROM deliveries d
       JOIN messages m ON m.message_id = d.message_id
       LEFT JOIN executions e ON e.execution_id = d.execution_id
      WHERE d.message_id = ? AND d.recipient_agent_id = ?`,
    messageId,
    recipientAgentId,
  );
}

function membershipActive(store: CommStore, groupId: string | null, agentId: string): boolean {
  if (groupId === null) return true;
  const row = store.get<{ agent_id: string }>(
    "SELECT agent_id FROM group_members WHERE group_id = ? AND agent_id = ? AND removed_at IS NULL",
    groupId,
    agentId,
  );
  return row !== null || agentId === "orchestrator";
}

/** True when a delivery may publish a live marker right now. */
export function deliveryEligible(store: CommStore, row: DeliveryFenceRow, now: string): boolean {
  if (row.state !== "pending") return false;
  if (row.exec_state !== "working") return false;
  if (row.exec_epoch === null || row.epoch === null || row.exec_epoch !== row.epoch) return false;
  if (row.lease_expires_at === null || row.lease_expires_at <= now) return false;
  return membershipActive(store, row.group_id, row.recipient_agent_id);
}

export interface ReconcileSummary {
  readonly markersWritten: number;
  readonly markersSkipped: number;
  readonly markersRemoved: number;
  readonly journalLines: number;
  readonly outboxFailures: number;
}

interface OutboxOutcome {
  readonly done: boolean;
  readonly skipped: boolean;
  readonly written: boolean;
  readonly removed: boolean;
}

async function processMarker(store: CommStore, paths: CommPaths, payload: MarkerPayload): Promise<OutboxOutcome> {
  const now = nowIso();
  const row = fenceRow(store, payload.messageId, payload.recipientAgentId);
  // Re-check inside one transaction: the fence and the delivery state move together.
  const eligible = store.tx(() => {
    if (!row) return false;
    if (row.execution_id !== payload.executionId) return false;
    if (!deliveryEligible(store, row, now)) {
      if (row.state === "pending") {
        store.run("UPDATE deliveries SET state = 'deferred', updated_at = ? WHERE delivery_id = ?", now, row.delivery_id);
      }
      return false;
    }
    store.run(
      "UPDATE deliveries SET state = 'delivered', instance_id = ?, updated_at = ? WHERE delivery_id = ?",
      payload.instanceId,
      now,
      row.delivery_id,
    );
    return true;
  });
  if (!eligible || !row) return { done: true, skipped: true, written: false, removed: false };

  const message = messageRow(store, payload.messageId);
  if (!message) return { done: true, skipped: true, written: false, removed: false };
  const marker = {
    messageId: message.message_id,
    groupId: message.group_id,
    sender: message.sender_agent_id,
    type: message.type,
    priority: message.priority,
    requiresResponse: message.requires_response === 1,
    executionId: payload.executionId,
    createdAt: message.created_at,
  };
  const dir = notificationDir(paths, payload.instanceId);
  await ensureDir(dir);
  await atomicWriteFile(markerPath(paths, payload.instanceId, payload.messageId), `${JSON.stringify(marker)}\n`, {
    mode: 0o600,
  });
  return { done: true, skipped: false, written: true, removed: false };
}

async function processRemoval(paths: CommPaths, payload: RemovalPayload): Promise<OutboxOutcome> {
  const removed = await removeFile(markerPath(paths, payload.instanceId, payload.messageId));
  return { done: true, skipped: false, written: false, removed };
}

export interface ReconcileOptions {
  readonly limit?: number;
}

/** Drain the outbox, then project every journal forward. Idempotent. */
export async function reconcile(
  store: CommStore,
  paths: CommPaths,
  { limit = 500 }: ReconcileOptions = {},
): Promise<ReconcileSummary> {
  // Any pending delivery whose execution is no longer working, leased, and at
  // the recorded epoch falls back to durable deferred state.
  const now = nowIso();
  store.run(
    `UPDATE deliveries SET state = 'deferred', updated_at = ?
      WHERE state = 'pending' AND (
        execution_id IS NULL OR NOT EXISTS (
          SELECT 1 FROM executions e
           WHERE e.execution_id = deliveries.execution_id
             AND e.state = 'working'
             AND e.epoch = deliveries.epoch
             AND e.lease_expires_at IS NOT NULL
             AND e.lease_expires_at > ?
        )
      )`,
    now,
    now,
  );

  const rows = store.all<OutboxRow>(
    "SELECT outbox_id, kind, payload_json, state, attempts FROM outbox WHERE state = 'pending' ORDER BY created_at LIMIT ?",
    limit,
  );
  let markersWritten = 0;
  let markersSkipped = 0;
  let markersRemoved = 0;
  let outboxFailures = 0;

  for (const row of rows) {
    let outcome: OutboxOutcome;
    try {
      const parsed: unknown = JSON.parse(row.payload_json);
      if (!isRecord(parsed)) throw new Error("payload is not an object");
      if (row.kind === "marker") {
        const payload = parsed as unknown as MarkerPayload;
        outcome = await processMarker(store, paths, payload);
        if (outcome.written) markersWritten += 1;
        if (outcome.skipped) markersSkipped += 1;
      } else if (row.kind === "remove_marker") {
        const payload = parsed as unknown as RemovalPayload;
        outcome = await processRemoval(paths, payload);
        if (outcome.removed) markersRemoved += 1;
      } else {
        outcome = { done: true, skipped: true, written: false, removed: false };
      }
    } catch {
      store.run("UPDATE outbox SET attempts = attempts + 1 WHERE outbox_id = ?", row.outbox_id);
      outboxFailures += 1;
      continue;
    }
    const state = outcome.done ? (outcome.skipped ? "skipped" : "done") : "pending";
    store.run("UPDATE outbox SET state = ?, attempts = attempts + 1 WHERE outbox_id = ?", state, row.outbox_id);
  }

  const journalLines = await projectJournals(store, paths);
  return { markersWritten, markersSkipped, markersRemoved, journalLines, outboxFailures };
}

interface ProjectionRow {
  readonly stream: string;
  readonly path: string;
  readonly last_sequence: number;
  readonly last_message_id: string | null;
}

function lastCompleteLine(text: string): string | null {
  const trimmed = text.endsWith("\n") ? text.slice(0, -1) : text;
  if (trimmed.length === 0) return null;
  const index = trimmed.lastIndexOf("\n");
  return index === -1 ? trimmed : trimmed.slice(index + 1);
}

interface ParsedJournalLine {
  readonly id?: string;
  readonly sequence?: number;
}

async function projectStream(
  store: CommStore,
  paths: CommPaths,
  stream: string,
  path: string,
  groupId: string | null,
  channelId: string | null,
): Promise<number> {
  const existing = store.get<ProjectionRow>("SELECT * FROM journal_projection WHERE stream = ?", stream);
  const raw = (await readText(path)) ?? "";
  let text = raw;
  if (text.length > 0 && !text.endsWith("\n")) {
    const lastLine = text.lastIndexOf("\n");
    text = lastLine === -1 ? "" : text.slice(0, lastLine + 1);
    await atomicWriteFile(path, text);
  }
  const last = lastCompleteLine(text);
  let fileSeq = 0;
  if (last !== null) {
    try {
      const parsed: unknown = JSON.parse(last);
      if (isRecord(parsed)) {
        const candidate = parsed as ParsedJournalLine;
        if (typeof candidate.sequence === "number") fileSeq = candidate.sequence;
      }
    } catch {
      fileSeq = existing?.last_sequence ?? 0;
    }
  }
  // A missing file is regenerated; the database is the source of truth.
  const base = text.length === 0 ? 0 : Math.max(fileSeq, existing?.last_sequence ?? 0);
  const rows = groupId !== null
    ? store.all<{ message_id: string; sequence: number }>(
        "SELECT message_id, sequence FROM messages WHERE group_id = ? AND sequence > ? ORDER BY sequence",
        groupId,
        base,
      )
    : store.all<{ message_id: string; sequence: number }>(
        "SELECT message_id, sequence FROM messages WHERE channel_id = ? AND sequence > ? ORDER BY sequence",
        channelId ?? "",
        base,
      );
  if (rows.length === 0) {
    if (!existing) {
      store.run(
        "INSERT INTO journal_projection (stream, path, last_sequence, last_message_id, updated_at) VALUES (?, ?, ?, ?, ?)",
        stream,
        path,
        base,
        null,
        nowIso(),
      );
    }
    return 0;
  }
  await ensureDir(join(path, ".."));
  let written = 0;
  for (const row of rows) {
    const message = messageRow(store, row.message_id);
    if (!message) continue;
    await appendLine(path, JSON.stringify(messageView(store, message)));
    written += 1;
  }
  const lastRow = rows[rows.length - 1];
  const lastSeq = lastRow?.sequence ?? base;
  const lastId = lastRow?.message_id ?? null;
  store.run(
    `INSERT INTO journal_projection (stream, path, last_sequence, last_message_id, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(stream) DO UPDATE SET last_sequence = excluded.last_sequence,
       last_message_id = excluded.last_message_id, updated_at = excluded.updated_at, path = excluded.path`,
    stream,
    path,
    lastSeq,
    lastId,
    nowIso(),
  );
  return written;
}

/** Append any message not yet projected to its group or channel journal. */
export async function projectJournals(store: CommStore, paths: CommPaths): Promise<number> {
  let written = 0;
  const groups = store.all<{ group_id: string }>("SELECT group_id FROM groups ORDER BY created_at");
  for (const group of groups) {
    const path = join(paths.groups, group.group_id, "messages.jsonl");
    await ensureDir(join(paths.groups, group.group_id));
    written += await projectStream(store, paths, `group:${group.group_id}`, path, group.group_id, null);
  }
  const channels = store.all<{ channel_id: string }>("SELECT channel_id FROM channels ORDER BY created_at");
  for (const channel of channels) {
    const path = join(paths.direct, channel.channel_id, "messages.jsonl");
    await ensureDir(join(paths.direct, channel.channel_id));
    written += await projectStream(store, paths, `channel:${channel.channel_id}`, path, null, channel.channel_id);
  }
  return written;
}

/** Remove every marker an instance owns. Used on offline transitions. */
export async function clearInstanceMarkers(store: CommStore, paths: CommPaths, instanceId: string): Promise<number> {
  const dir = notificationDir(paths, instanceId);
  const entries = await listDir(dir);
  let removed = 0;
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".new")) continue;
    if (await removeFile(join(dir, entry.name))) removed += 1;
  }
  // Any queued marker for this instance would now be stale; drop it.
  store.run(
    "UPDATE outbox SET state = 'skipped' WHERE state = 'pending' AND kind = 'marker' AND payload_json LIKE ?",
    `%"instanceId":"${instanceId}"%`,
  );
  return removed;
}

/** Small helper used by the CLI's `wait` command. */
export async function waitForDelivery(
  store: CommStore,
  messageId: string,
  recipientAgentId: string,
  timeoutMs: number,
  sleep: (ms: number) => Promise<void>,
): Promise<string> {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const row = store.get<{ state: string }>(
      "SELECT state FROM deliveries WHERE message_id = ? AND recipient_agent_id = ?",
      messageId,
      recipientAgentId,
    );
    if (row && (row.state === "delivered" || row.state === "acknowledged")) return row.state;
    if (Date.now() >= deadline) return row?.state ?? "missing";
    await sleep(250);
  }
}

export async function readMarker(paths: CommPaths, instanceId: string, messageId: string): Promise<string | null> {
  return readText(markerPath(paths, instanceId, messageId));
}
