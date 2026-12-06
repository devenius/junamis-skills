// Row-to-contract projections. One place builds the JSON shape so the CLI, the
// journals, and the marker payloads cannot drift apart.

import type { DeliveryState, DeliveryView, MessagePriority, MessageRecord, MessageType, MessageView } from "../types/comm.js";
import type { CommStore } from "./store.js";

interface RecipientRow {
  readonly agent_id: string;
  readonly kind: string;
}

export function messageView(store: CommStore, message: MessageRecord): MessageView {
  const recipients = store.all<RecipientRow>(
    "SELECT agent_id, kind FROM message_recipients WHERE message_id = ? ORDER BY kind, agent_id",
    message.message_id,
  );
  const requested = recipients.filter((row) => row.kind === "requested").map((row) => row.agent_id);
  const effective = recipients.filter((row) => row.kind === "effective").map((row) => row.agent_id);
  const required = recipients.filter((row) => row.kind === "required_responder").map((row) => row.agent_id);
  return {
    schemaVersion: 1,
    id: message.message_id,
    sequence: message.sequence,
    projectId: message.project_id,
    groupId: message.group_id,
    channelId: message.channel_id,
    assignmentId: message.assignment_id,
    sender: message.sender_agent_id,
    senderInstanceId: message.sender_instance_id,
    requestedRecipients: requested,
    effectiveRecipients: effective,
    requiredResponders: required,
    type: message.type as MessageType,
    priority: message.priority as MessagePriority,
    content: message.content,
    requiresResponse: message.requires_response === 1,
    replyTo: message.reply_to,
    threadId: message.thread_id,
    decisionId: message.decision_id,
    idempotencyKey: message.idempotency_key,
    createdAt: message.created_at,
  };
}

interface DeliveryRow {
  readonly delivery_id: string;
  readonly message_id: string;
  readonly recipient_agent_id: string;
  readonly instance_id: string | null;
  readonly state: string;
  readonly execution_id: string | null;
  readonly epoch: number | null;
  readonly updated_at: string;
}

export function deliveryView(row: DeliveryRow): DeliveryView {
  return {
    deliveryId: row.delivery_id,
    messageId: row.message_id,
    recipient: row.recipient_agent_id,
    instanceId: row.instance_id,
    state: row.state as DeliveryState,
    executionId: row.execution_id,
    epoch: row.epoch,
    updatedAt: row.updated_at,
  };
}

export function messageRow(store: CommStore, messageId: string): MessageRecord | null {
  return store.get<MessageRecord>("SELECT * FROM messages WHERE message_id = ?", messageId);
}
