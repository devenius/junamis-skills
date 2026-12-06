// Targeted messages.
//
// One logical message is persisted once. Each effective recipient gets one
// delivery row. Only a delivery for a working, leased execution is eligible to
// publish a marker; every other delivery stays durable and deferred.

import { createHash } from "node:crypto";
import { nowIso } from "../orchestrator/time.js";
import { isOneOf } from "../types/guards.js";
import {
  ConflictError,
  InvalidInputError,
  NotFoundError,
  NotMemberError,
  UnauthorizedError,
} from "./errors.js";
import { makeId } from "./ids.js";
import { enqueueMarker, markerPath } from "./delivery.js";
import { isMember, requireGroup, requireWritableGroup } from "./groups.js";
import { liveExecutionForAgent } from "./presence.js";
import { messageRow, messageView } from "./view.js";
import { removeFile } from "../orchestrator/fsx.js";
import { MESSAGE_PRIORITIES, MESSAGE_TYPES, ORCHESTRATOR_AGENT_ID } from "../types/comm.js";
import type {
  CommIdentity,
  DeliveryState,
  MessagePriority,
  MessageRecord,
  MessageType,
  MessageView,
} from "../types/comm.js";
import type { CommPaths } from "./paths.js";
import type { CommStore } from "./store.js";

export const MAX_CONTENT_BYTES = 64 * 1024;
export const MAX_RECIPIENTS = 100;

export interface SendInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly identity: CommIdentity;
  readonly groupRef?: string | undefined;
  readonly channelTo?: readonly string[] | undefined;
  readonly to: readonly string[];
  readonly type: string;
  readonly priority: string;
  readonly content: string;
  readonly requiresResponse?: boolean | undefined;
  readonly responders?: readonly string[] | undefined;
  readonly replyTo?: string | undefined;
  readonly threadId?: string | undefined;
  readonly decisionId?: string | undefined;
  readonly idempotencyKey?: string | undefined;
  readonly assignmentId?: string | undefined;
}

export interface SendResult {
  readonly message: MessageView;
  readonly deliveries: readonly { recipient: string; state: DeliveryState }[];
  readonly deduplicated: boolean;
}

function contentHash(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function normalizeList(values: readonly string[], { required }: { required: boolean }): string[] {
  const cleaned = values.flatMap((value) => value.split(",")).map((value) => value.trim()).filter((value) => value.length > 0);
  const unique = [...new Set(cleaned)];
  if (required && unique.length === 0) throw new InvalidInputError("at least one explicit recipient is required (--to)");
  if (unique.length > MAX_RECIPIENTS) throw new InvalidInputError(`at most ${String(MAX_RECIPIENTS)} recipients are allowed`);
  return unique;
}

function validateBody(type: string, priority: string, content: string): { type: MessageType; priority: MessagePriority } {
  if (!isOneOf(type, MESSAGE_TYPES)) throw new InvalidInputError(`invalid message type ${type}`);
  if (!isOneOf(priority, MESSAGE_PRIORITIES)) throw new InvalidInputError(`invalid priority ${priority}`);
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes === 0) throw new InvalidInputError("message content must not be empty");
  if (bytes > MAX_CONTENT_BYTES) throw new InvalidInputError(`message content exceeds ${String(MAX_CONTENT_BYTES)} bytes`);
  return { type, priority };
}

interface ChannelRow {
  readonly channel_id: string;
  readonly project_id: string;
  readonly participant_set: string;
  readonly created_at: string;
}

function channelKey(participants: readonly string[]): string {
  return [...new Set(participants)].sort().join(",");
}

function ensureChannel(store: CommStore, participants: readonly string[]): ChannelRow {
  const key = channelKey(participants);
  const existing = store.get<ChannelRow>(
    "SELECT * FROM channels WHERE project_id = ? AND participant_set = ?",
    store.projectId,
    key,
  );
  if (existing) return existing;
  const channelId = makeId("chn");
  store.run(
    "INSERT INTO channels (channel_id, project_id, participant_set, created_at) VALUES (?, ?, ?, ?)",
    channelId,
    store.projectId,
    key,
    nowIso(),
  );
  const created = store.get<ChannelRow>("SELECT * FROM channels WHERE channel_id = ?", channelId);
  if (!created) throw new ConflictError("channel creation failed");
  return created;
}

function requireChannelAccess(store: CommStore, channelId: string, identity: CommIdentity): ChannelRow {
  const channel = store.get<ChannelRow>("SELECT * FROM channels WHERE channel_id = ? AND project_id = ?", channelId, store.projectId);
  if (!channel) throw new NotFoundError(`unknown channel ${channelId}`);
  if (identity.role === "orchestrator") return channel;
  if (!channel.participant_set.split(",").includes(identity.agentId)) {
    throw new UnauthorizedError(`agent ${identity.agentId} is not a participant in this channel`);
  }
  return channel;
}

interface DeliveryDecision {
  readonly recipient: string;
  readonly state: "pending" | "deferred";
  readonly instanceId: string | null;
  readonly executionId: string | null;
  readonly epoch: number | null;
}

function decideDelivery(store: CommStore, recipient: string, now: string): DeliveryDecision {
  const execution = liveExecutionForAgent(store, recipient, now);
  if (!execution) return { recipient, state: "deferred", instanceId: null, executionId: null, epoch: null };
  return {
    recipient,
    state: "pending",
    instanceId: execution.instance_id,
    executionId: execution.execution_id,
    epoch: execution.epoch,
  };
}

export function send(input: SendInput): SendResult {
  const { store, identity, groupRef, channelTo, replyTo, idempotencyKey } = input;
  const { type, priority } = validateBody(input.type, input.priority, input.content);
  const requested = normalizeList(input.to, { required: true });
  const responders = normalizeList(input.responders ?? [], { required: false });

  let groupId: string | null = null;
  let channelId: string | null = null;
  const parent = replyTo ? messageRow(store, replyTo) : null;
  if (replyTo && !parent) throw new NotFoundError(`unknown message ${replyTo}`);

  if (channelTo !== undefined || parent?.channel_id != null) {
    if (groupRef !== undefined) throw new InvalidInputError("choose either --group or --direct, not both");
    const channel = parent?.channel_id
      ? requireChannelAccess(store, parent.channel_id, identity)
      : ensureChannel(store, [identity.agentId, ORCHESTRATOR_AGENT_ID, ...requested]);
    channelId = channel.channel_id;
    for (const recipient of requested) {
      if (recipient !== ORCHESTRATOR_AGENT_ID && !channel.participant_set.split(",").includes(recipient)) {
        throw new InvalidInputError(`recipient ${recipient} is not in the channel`);
      }
    }
  } else {
    if (!groupRef) throw new InvalidInputError("a group is required (--group) or a direct channel (--direct)");
    const group = replyTo
      ? requireGroup(store, groupRef, identity)
      : requireWritableGroup(store, groupRef, identity);
    if (group.status !== "active") throw new ConflictError(`group ${group.name} is ${group.status}`);
    groupId = group.group_id;
    for (const recipient of requested) {
      if (recipient === ORCHESTRATOR_AGENT_ID) continue;
      if (!isMember(store, group.group_id, recipient)) {
        throw new InvalidInputError(`recipient ${recipient} is not a member of ${group.name}`);
      }
    }
    if (identity.role !== "orchestrator" && !isMember(store, group.group_id, identity.agentId)) {
      throw new NotMemberError(`agent ${identity.agentId} is not a member of ${group.name}`);
    }
  }

  if (parent) {
    if (parent.group_id !== null && groupId !== null && parent.group_id !== groupId) {
      throw new InvalidInputError("reply must target the parent message's group");
    }
    if (parent.group_id !== null) {
      requireGroup(store, parent.group_id, identity);
      groupId = parent.group_id;
    }
  }

  const effective = [...requested];
  if (identity.role === "agent" && !effective.includes(ORCHESTRATOR_AGENT_ID)) {
    effective.push(ORCHESTRATOR_AGENT_ID);
  }
  for (const responder of responders) {
    if (!requested.includes(responder) && responder !== ORCHESTRATOR_AGENT_ID) {
      throw new InvalidInputError(`required responder ${responder} must also be a recipient`);
    }
  }

  const existing = idempotencyKey
    ? store.get<MessageRecord>(
        `SELECT * FROM messages
          WHERE sender_agent_id = ? AND idempotency_key = ?
            AND ((group_id IS NOT NULL AND group_id = ?) OR (channel_id IS NOT NULL AND channel_id = ?))`,
        identity.agentId,
        idempotencyKey,
        groupId ?? "",
        channelId ?? "",
      )
    : null;
  if (existing) {
    const deliveries = store.all<{ recipient_agent_id: string; state: string }>(
      "SELECT recipient_agent_id, state FROM deliveries WHERE message_id = ? ORDER BY recipient_agent_id",
      existing.message_id,
    );
    return {
      message: messageView(store, existing),
      deliveries: deliveries.map((row) => ({ recipient: row.recipient_agent_id, state: row.state as DeliveryState })),
      deduplicated: true,
    };
  }

  const at = nowIso();
  const messageId = makeId("msg");
  const threadId = input.threadId ?? parent?.thread_id ?? makeId("thr");
  const requiresResponse = input.requiresResponse === true || responders.length > 0;

  const decisions = effective
    .filter((recipient) => recipient !== identity.agentId)
    .filter((recipient) => (groupId !== null ? recipient === ORCHESTRATOR_AGENT_ID || isMember(store, groupId, recipient) : true))
    .map((recipient) => decideDelivery(store, recipient, at));

  store.tx(() => {
    let sequence = 0;
    if (groupId !== null) {
      store.run("UPDATE groups SET next_sequence = next_sequence + 1, updated_at = ? WHERE group_id = ?", at, groupId);
      const row = store.get<{ next_sequence: number }>("SELECT next_sequence FROM groups WHERE group_id = ?", groupId);
      sequence = (row?.next_sequence ?? 1) - 1;
    } else if (channelId !== null) {
      const row = store.get<{ next: number }>(
        "SELECT COALESCE(MAX(sequence), 0) + 1 AS next FROM messages WHERE channel_id = ?",
        channelId,
      );
      sequence = row?.next ?? 1;
    }
    store.run(
      `INSERT INTO messages (message_id, project_id, group_id, channel_id, sequence, sender_agent_id, sender_instance_id,
         assignment_id, type, priority, content, requires_response, reply_to, thread_id, decision_id, idempotency_key, content_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      messageId,
      store.projectId,
      groupId,
      channelId,
      sequence,
      identity.agentId,
      identity.instanceId,
      input.assignmentId ?? null,
      type,
      priority,
      input.content,
      requiresResponse ? 1 : 0,
      parent?.message_id ?? null,
      threadId,
      input.decisionId ?? null,
      idempotencyKey ?? null,
      contentHash(input.content),
      at,
    );
    for (const recipient of requested) {
      store.run(
        "INSERT OR IGNORE INTO message_recipients (message_id, agent_id, kind) VALUES (?, ?, 'requested')",
        messageId,
        recipient,
      );
    }
    for (const recipient of effective) {
      store.run(
        "INSERT OR IGNORE INTO message_recipients (message_id, agent_id, kind) VALUES (?, ?, 'effective')",
        messageId,
        recipient,
      );
    }
    for (const responder of responders) {
      store.run(
        "INSERT OR IGNORE INTO message_recipients (message_id, agent_id, kind) VALUES (?, ?, 'required_responder')",
        messageId,
        responder,
      );
    }
    for (const decision of decisions) {
      store.run(
        "INSERT INTO deliveries (delivery_id, message_id, recipient_agent_id, instance_id, state, execution_id, epoch, claimed_at, acknowledged_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?)",
        makeId("dlv"),
        messageId,
        decision.recipient,
        decision.instanceId,
        decision.state,
        decision.executionId,
        decision.epoch,
        at,
      );
      if (decision.state === "pending" && decision.instanceId && decision.executionId && decision.epoch !== null) {
        enqueueMarker(store, {
          messageId,
          recipientAgentId: decision.recipient,
          instanceId: decision.instanceId,
          executionId: decision.executionId,
          epoch: decision.epoch,
        });
      }
    }
    if (parent && parent.requires_response === 1) {
      store.run(
        "INSERT OR IGNORE INTO responses (message_id, responder_agent_id, response_message_id, created_at) VALUES (?, ?, ?, ?)",
        parent.message_id,
        identity.agentId,
        messageId,
        at,
      );
    }
    store.audit(
      "message_sent",
      { messageId, groupId, channelId, sequence, requested, effective, type, priority },
      identity,
    );
  });

  const message = messageRow(store, messageId);
  if (!message) throw new ConflictError("message was not persisted");
  return {
    message: messageView(store, message),
    deliveries: decisions.map((decision) => ({ recipient: decision.recipient, state: decision.state })),
    deduplicated: false,
  };
}

export interface ReadInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly groupRef: string;
  readonly after?: number | undefined;
  readonly limit?: number | undefined;
}

export function readGroup({ store, identity, groupRef, after = 0, limit = 50 }: ReadInput): MessageView[] {
  const group = requireGroup(store, groupRef, identity);
  const rows = store.all<MessageRecord>(
    "SELECT * FROM messages WHERE group_id = ? AND sequence > ? ORDER BY sequence LIMIT ?",
    group.group_id,
    after,
    Math.min(Math.max(limit, 1), 200),
  );
  return rows.map((row) => messageView(store, row));
}

export interface ChannelReadInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly channelId: string;
  readonly after?: number | undefined;
  readonly limit?: number | undefined;
}

export function readChannel({ store, identity, channelId, after = 0, limit = 50 }: ChannelReadInput): MessageView[] {
  requireChannelAccess(store, channelId, identity);
  const rows = store.all<MessageRecord>(
    "SELECT * FROM messages WHERE channel_id = ? AND sequence > ? ORDER BY sequence LIMIT ?",
    channelId,
    after,
    Math.min(Math.max(limit, 1), 200),
  );
  return rows.map((row) => messageView(store, row));
}

export interface InboxItem {
  readonly message: MessageView;
  readonly deliveryState: DeliveryState;
  readonly groupId: string | null;
  readonly channelId: string | null;
}

export interface InboxInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly unread?: boolean | undefined;
  readonly limit?: number | undefined;
}

export function inbox({ store, identity, unread = true, limit = 50 }: InboxInput): InboxItem[] {
  const states = unread ? ["deferred", "pending", "delivered", "processing"] : ["deferred", "pending", "delivered", "processing", "acknowledged"];
  const placeholders = states.map(() => "?").join(",");
  const rows = store.all<{ message_id: string; state: string; group_id: string | null; channel_id: string | null }>(
    `SELECT d.message_id, d.state, m.group_id, m.channel_id
       FROM deliveries d JOIN messages m ON m.message_id = d.message_id
      WHERE d.recipient_agent_id = ? AND d.state IN (${placeholders})
      ORDER BY CASE m.priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, m.created_at
      LIMIT ?`,
    identity.agentId,
    ...states,
    Math.min(Math.max(limit, 1), 200),
  );
  const out: InboxItem[] = [];
  for (const row of rows) {
    const message = messageRow(store, row.message_id);
    if (!message) continue;
    out.push({
      message: messageView(store, message),
      deliveryState: row.state as DeliveryState,
      groupId: row.group_id,
      channelId: row.channel_id,
    });
  }
  return out;
}

export interface AckInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly identity: CommIdentity;
  readonly messageId: string;
}

export interface AckResult {
  readonly messageId: string;
  readonly state: DeliveryState;
  readonly deduplicated: boolean;
}

export async function ack({ store, paths, identity, messageId }: AckInput): Promise<AckResult> {
  const delivery = store.get<{ delivery_id: string; state: string }>(
    "SELECT delivery_id, state FROM deliveries WHERE message_id = ? AND recipient_agent_id = ?",
    messageId,
    identity.agentId,
  );
  if (!delivery) throw new NotFoundError(`no delivery of ${messageId} for ${identity.agentId}`);
  if (delivery.state === "acknowledged") {
    return { messageId, state: "acknowledged", deduplicated: true };
  }
  if (delivery.state === "cancelled") throw new ConflictError("delivery was cancelled");
  store.tx(() => {
    store.run(
      "UPDATE deliveries SET state = 'acknowledged', acknowledged_at = ?, updated_at = ? WHERE delivery_id = ?",
      nowIso(),
      nowIso(),
      delivery.delivery_id,
    );
    store.audit("message_acknowledged", { messageId }, identity);
  });
  await removeFile(markerPath(paths, identity.instanceId, messageId));
  return { messageId, state: "acknowledged", deduplicated: false };
}

export interface WatchInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly groupRef: string;
  readonly after?: number | undefined;
  readonly limit?: number | undefined;
}

/** A single transport-level poll. The caller may loop; nothing here calls a model. */
export function watch({ store, identity, groupRef, after = 0, limit = 50 }: WatchInput): MessageView[] {
  return readGroup({ store, identity, groupRef, after, limit });
}
