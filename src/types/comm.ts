// The CACC contract shapes shared by the store, the service, and the CLI.
//
// The contract itself is docs/specs/cacc.md. These types describe the durable
// records; the store keeps them and the CLI projects them to JSON.

export type ExecutionState = "working" | "idle" | "offline" | "suspended" | "failed";

export type GroupStatus = "active" | "closed" | "archived";

export type DeliveryState =
  | "deferred"
  | "pending"
  | "delivered"
  | "processing"
  | "acknowledged"
  | "cancelled";

export type MemberKind = "requested" | "effective" | "required_responder";

export type IdentityRole = "orchestrator" | "agent";

export type MessageType =
  | "information"
  | "question"
  | "response"
  | "proposal"
  | "decision"
  | "warning"
  | "conflict"
  | "dependency"
  | "blocking"
  | "approval"
  | "objection"
  | "progress"
  | "handoff"
  | "completion"
  | "instruction";

export type MessagePriority = "low" | "normal" | "high";

export type DecisionState =
  | "proposed"
  | "under_review"
  | "approved"
  | "implementing"
  | "implemented"
  | "objected"
  | "escalated"
  | "rejected"
  | "superseded";

export type ClaimMode = "shared" | "exclusive";

export type ClaimStatus = "active" | "released" | "expired" | "conflict";

export type OwnerRequestStatus = "draft" | "ready" | "withdrawn";

export type OwnerOutcome =
  | "accepted"
  | "in_progress"
  | "completed"
  | "rejected"
  | "blocked"
  | "withdrawn"
  | "invalid";

export const MESSAGE_TYPES: readonly MessageType[] = Object.freeze([
  "information",
  "question",
  "response",
  "proposal",
  "decision",
  "warning",
  "conflict",
  "dependency",
  "blocking",
  "approval",
  "objection",
  "progress",
  "handoff",
  "completion",
  "instruction",
]);

export const MESSAGE_PRIORITIES: readonly MessagePriority[] = Object.freeze(["low", "normal", "high"]);

export const EXECUTION_STATES: readonly ExecutionState[] = Object.freeze([
  "working",
  "idle",
  "offline",
  "suspended",
  "failed",
]);

export const DELIVERY_STATES: readonly DeliveryState[] = Object.freeze([
  "deferred",
  "pending",
  "delivered",
  "processing",
  "acknowledged",
  "cancelled",
]);

export const OWNER_REQUEST_TYPES: readonly string[] = Object.freeze([
  "instruction",
  "question",
  "approval",
  "rejection",
  "clarification",
  "priority_change",
  "pause",
  "resume",
  "cancel",
  "feedback",
]);

/** The authenticated caller of one CLI operation. Never supplied by the wire. */
export interface CommIdentity {
  readonly role: IdentityRole;
  readonly agentId: string;
  readonly instanceId: string;
  readonly tokenHash: string;
}

export const ORCHESTRATOR_AGENT_ID = "orchestrator";
export const ORCHESTRATOR_INSTANCE_ID = "orchestrator";

/** One agent-originated or orchestrator-originated message, as persisted. */
export interface MessageRecord {
  readonly message_id: string;
  readonly project_id: string;
  readonly group_id: string | null;
  readonly channel_id: string | null;
  readonly sequence: number;
  readonly sender_agent_id: string;
  readonly sender_instance_id: string;
  readonly assignment_id: string | null;
  readonly type: MessageType;
  readonly priority: MessagePriority;
  readonly content: string;
  readonly requires_response: number;
  readonly reply_to: string | null;
  readonly thread_id: string;
  readonly decision_id: string | null;
  readonly idempotency_key: string | null;
  readonly created_at: string;
}

export interface MessageView {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly sequence: number;
  readonly projectId: string;
  readonly groupId: string | null;
  readonly channelId: string | null;
  readonly assignmentId: string | null;
  readonly sender: string;
  readonly senderInstanceId: string;
  readonly requestedRecipients: readonly string[];
  readonly effectiveRecipients: readonly string[];
  readonly requiredResponders: readonly string[];
  readonly type: MessageType;
  readonly priority: MessagePriority;
  readonly content: string;
  readonly requiresResponse: boolean;
  readonly replyTo: string | null;
  readonly threadId: string;
  readonly decisionId: string | null;
  readonly idempotencyKey: string | null;
  readonly createdAt: string;
}

export interface DeliveryView {
  readonly deliveryId: string;
  readonly messageId: string;
  readonly recipient: string;
  readonly instanceId: string | null;
  readonly state: DeliveryState;
  readonly executionId: string | null;
  readonly epoch: number | null;
  readonly updatedAt: string;
}

export interface GroupView {
  readonly groupId: string;
  readonly name: string;
  readonly purpose: string | null;
  readonly status: GroupStatus;
  readonly members: readonly string[];
  readonly nextSequence: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PresenceView {
  readonly agentId: string;
  readonly instanceId: string;
  readonly executionId: string;
  readonly assignmentId: string | null;
  readonly state: ExecutionState;
  readonly phase: string | null;
  readonly leaseExpiresAt: string | null;
  readonly heartbeatAt: string | null;
  readonly epoch: number;
  readonly live: boolean;
}

export interface DecisionView {
  readonly decisionId: string;
  readonly groupId: string;
  readonly revision: number;
  readonly state: DecisionState;
  readonly subject: string;
  readonly summary: string | null;
  readonly rationale: string | null;
  readonly proposedBy: string;
  readonly responses: readonly {
    readonly agentId: string;
    readonly response: "approve" | "object";
    readonly comment: string | null;
  }[];
  readonly updatedAt: string;
}

export interface ClaimView {
  readonly claimId: string;
  readonly resourceKey: string;
  readonly ownerAgentId: string;
  readonly assignmentId: string | null;
  readonly mode: ClaimMode;
  readonly purpose: string;
  readonly status: ClaimStatus;
  readonly leaseExpiresAt: string | null;
}

export interface CommStatus {
  readonly projectId: string;
  readonly root: string;
  readonly orchestrator: PresenceView | null;
  readonly agents: readonly PresenceView[];
  readonly groups: readonly GroupView[];
  readonly deliveries: Readonly<Record<DeliveryState, number>>;
}
