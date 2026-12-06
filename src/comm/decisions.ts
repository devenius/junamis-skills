// Revisioned shared decisions.
//
// A proposal is one message plus one decision row. Approvals are recorded per
// revision, so a material edit invalidates every earlier approval. Only the
// orchestrator may override an unresolved decision.

import { nowIso } from "../orchestrator/time.js";
import { ConflictError, InvalidInputError, NotFoundError, UnauthorizedError } from "./errors.js";
import { makeId } from "./ids.js";
import { requireGroup, requireOrchestrator, isMember } from "./groups.js";
import { send } from "./messages.js";
import type { CommPaths } from "./paths.js";
import type { CommIdentity, DecisionState, DecisionView } from "../types/comm.js";
import type { CommStore } from "./store.js";

interface DecisionRow {
  readonly decision_id: string;
  readonly project_id: string;
  readonly group_id: string;
  readonly revision: number;
  readonly state: DecisionState;
  readonly subject: string;
  readonly summary: string | null;
  readonly rationale: string | null;
  readonly proposed_by: string;
  readonly created_at: string;
  readonly updated_at: string;
}

interface DecisionResponseRow {
  readonly agent_id: string;
  readonly response: "approve" | "object";
  readonly comment: string | null;
}

const TERMINAL: readonly DecisionState[] = ["implemented", "rejected", "superseded"];

export function decisionView(store: CommStore, row: DecisionRow): DecisionView {
  const responses = store.all<DecisionResponseRow>(
    "SELECT agent_id, response, comment FROM decision_responses WHERE decision_id = ? AND revision = ? ORDER BY created_at",
    row.decision_id,
    row.revision,
  );
  return {
    decisionId: row.decision_id,
    groupId: row.group_id,
    revision: row.revision,
    state: row.state,
    subject: row.subject,
    summary: row.summary,
    rationale: row.rationale,
    proposedBy: row.proposed_by,
    responses: responses.map((response) => ({
      agentId: response.agent_id,
      response: response.response,
      comment: response.comment,
    })),
    updatedAt: row.updated_at,
  };
}

export interface ProposeInput {
  readonly store: CommStore;
  readonly paths: CommPaths;
  readonly identity: CommIdentity;
  readonly groupRef: string;
  readonly subject: string;
  readonly summary?: string | undefined;
  readonly rationale?: string | undefined;
  readonly resources?: readonly string[] | undefined;
  readonly responders: readonly string[];
  readonly deadline?: string | undefined;
  readonly recipients?: readonly string[] | undefined;
}

export interface ProposeResult {
  readonly decision: DecisionView;
  readonly messageId: string;
}

export function propose({
  store,
  paths,
  identity,
  groupRef,
  subject,
  summary,
  rationale,
  resources = [],
  responders,
  deadline,
  recipients,
}: ProposeInput): ProposeResult {
  if (subject.trim().length === 0) throw new InvalidInputError("a decision subject is required");
  const group = requireGroup(store, groupRef, identity);
  if (group.status !== "active") throw new ConflictError(`group ${group.name} is ${group.status}`);
  const required = [...new Set(responders.map((value) => value.trim()).filter((value) => value.length > 0))];
  if (required.length === 0) throw new InvalidInputError("at least one required responder is required");
  for (const responder of required) {
    if (!isMember(store, group.group_id, responder)) {
      throw new InvalidInputError(`responder ${responder} is not a member of ${group.name}`);
    }
  }
  const targets = [...new Set([...(recipients ?? required)])];
  for (const target of targets) {
    if (!isMember(store, group.group_id, target)) {
      throw new InvalidInputError(`recipient ${target} is not a member of ${group.name}`);
    }
  }

  const at = nowIso();
  const decisionId = makeId("dec");
  store.tx(() => {
    store.run(
      `INSERT INTO decisions (decision_id, project_id, group_id, revision, state, subject, summary, rationale, proposed_by, created_at, updated_at)
       VALUES (?, ?, ?, 1, 'proposed', ?, ?, ?, ?, ?, ?)`,
      decisionId,
      store.projectId,
      group.group_id,
      subject,
      summary ?? null,
      rationale ?? null,
      identity.agentId,
      at,
      at,
    );
    store.audit("decision_proposed", { decisionId, subject, resources, deadline: deadline ?? null }, identity);
  });

  const body = [subject, summary ?? "", resources.length > 0 ? `Resources: ${resources.join(", ")}` : "", deadline ? `Due: ${deadline}` : ""]
    .filter((line) => line.length > 0)
    .join("\n");
  const result = send({
    store,
    paths,
    identity,
    groupRef: group.group_id,
    to: targets,
    type: "proposal",
    priority: "high",
    content: body,
    requiresResponse: true,
    responders: required,
    decisionId,
    assignmentId: undefined,
    idempotencyKey: `${decisionId}-proposal`,
    threadId: `thr_${decisionId}`,
  });

  return { decision: getDecision(store, decisionId, identity), messageId: result.message.id };
}

export function getDecision(store: CommStore, decisionId: string, identity: CommIdentity): DecisionView {
  const row = store.get<DecisionRow>("SELECT * FROM decisions WHERE decision_id = ?", decisionId);
  if (!row) throw new NotFoundError(`unknown decision ${decisionId}`);
  requireGroup(store, row.group_id, identity);
  return decisionView(store, row);
}

export interface RespondInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly decisionId: string;
  readonly revision: number;
  readonly response: "approve" | "object";
  readonly comment?: string | undefined;
}

function requiredResponders(store: CommStore, decisionId: string): string[] {
  const row = store.get<{ message_id: string }>(
    "SELECT message_id FROM messages WHERE decision_id = ? ORDER BY created_at DESC LIMIT 1",
    decisionId,
  );
  if (!row) return [];
  const responders = store.all<{ agent_id: string }>(
    "SELECT agent_id FROM message_recipients WHERE message_id = ? AND kind = 'required_responder' ORDER BY agent_id",
    row.message_id,
  );
  return responders.map((entry) => entry.agent_id);
}

export function respond({
  store,
  identity,
  decisionId,
  revision,
  response,
  comment,
}: RespondInput): DecisionView {
  const row = store.get<DecisionRow>("SELECT * FROM decisions WHERE decision_id = ?", decisionId);
  if (!row) throw new NotFoundError(`unknown decision ${decisionId}`);
  requireGroup(store, row.group_id, identity);
  if (TERMINAL.includes(row.state)) throw new ConflictError(`decision is ${row.state}`);
  if (row.revision !== revision) {
    throw new ConflictError(`decision is at revision ${String(row.revision)}, not ${String(revision)}`);
  }
  const responders = requiredResponders(store, decisionId);
  if (responders.length > 0 && !responders.includes(identity.agentId) && identity.role !== "orchestrator") {
    throw new UnauthorizedError(`agent ${identity.agentId} is not a required responder`);
  }

  const at = nowIso();
  store.tx(() => {
    store.run(
      "INSERT INTO decision_responses (decision_id, revision, agent_id, response, comment, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(decision_id, revision, agent_id) DO UPDATE SET response = excluded.response, comment = excluded.comment, created_at = excluded.created_at",
      decisionId,
      revision,
      identity.agentId,
      response,
      comment ?? null,
      at,
    );
    if (response === "object") {
      store.run("UPDATE decisions SET state = 'objected', updated_at = ? WHERE decision_id = ?", at, decisionId);
    } else {
      const approvals = store.all<{ agent_id: string }>(
        "SELECT agent_id FROM decision_responses WHERE decision_id = ? AND revision = ? AND response = 'approve'",
        decisionId,
        revision,
      );
      const approved = new Set(approvals.map((entry) => entry.agent_id));
      const everyone = responders.length > 0 ? responders : [];
      const complete = everyone.length > 0 && everyone.every((responder) => approved.has(responder));
      store.run(
        "UPDATE decisions SET state = ?, updated_at = ? WHERE decision_id = ?",
        complete ? "approved" : "under_review",
        at,
        decisionId,
      );
    }
    store.audit("decision_response", { decisionId, revision, response }, identity);
  });
  return getDecision(store, decisionId, identity);
}

export interface TransitionDecisionInput {
  readonly store: CommStore;
  readonly identity: CommIdentity;
  readonly decisionId: string;
  readonly to: DecisionState;
  readonly rationale?: string | undefined;
}

const ORCHESTRATOR_ONLY: readonly DecisionState[] = ["escalated", "rejected", "approved", "implementing", "implemented", "superseded"];

export function transitionDecision({ store, identity, decisionId, to, rationale }: TransitionDecisionInput): DecisionView {
  const row = store.get<DecisionRow>("SELECT * FROM decisions WHERE decision_id = ?", decisionId);
  if (!row) throw new NotFoundError(`unknown decision ${decisionId}`);
  requireGroup(store, row.group_id, identity);
  if (ORCHESTRATOR_ONLY.includes(to)) requireOrchestrator(identity);
  const allowed: Readonly<Record<DecisionState, readonly DecisionState[]>> = {
    proposed: ["under_review", "escalated", "rejected", "superseded"],
    under_review: ["approved", "objected", "escalated", "rejected", "superseded"],
    approved: ["implementing", "superseded"],
    implementing: ["implemented", "superseded"],
    implemented: [],
    objected: ["escalated", "rejected", "under_review", "superseded"],
    escalated: ["approved", "rejected", "superseded"],
    rejected: [],
    superseded: [],
  };
  if (!allowed[row.state].includes(to)) {
    throw new ConflictError(`decision cannot move from ${row.state} to ${to}`);
  }
  store.tx(() => {
    store.run(
      "UPDATE decisions SET state = ?, updated_at = ?, rationale = COALESCE(?, rationale) WHERE decision_id = ?",
      to,
      nowIso(),
      rationale ?? null,
      decisionId,
    );
    store.audit("decision_transition", { decisionId, from: row.state, to, rationale: rationale ?? null }, identity);
  });
  return getDecision(store, decisionId, identity);
}

/** A material edit invalidates every earlier approval on the revision. */
export function reviseDecision(
  store: CommStore,
  identity: CommIdentity,
  decisionId: string,
  fields: { summary?: string | undefined; rationale?: string | undefined },
): DecisionView {
  const row = store.get<DecisionRow>("SELECT * FROM decisions WHERE decision_id = ?", decisionId);
  if (!row) throw new NotFoundError(`unknown decision ${decisionId}`);
  requireGroup(store, row.group_id, identity);
  if (identity.role !== "orchestrator" && identity.agentId !== row.proposed_by) {
    throw new UnauthorizedError("only the proposer or the orchestrator may revise a decision");
  }
  if (TERMINAL.includes(row.state)) throw new ConflictError(`decision is ${row.state}`);
  const at = nowIso();
  store.tx(() => {
    store.run(
      "UPDATE decisions SET revision = revision + 1, state = 'proposed', summary = COALESCE(?, summary), rationale = COALESCE(?, rationale), updated_at = ? WHERE decision_id = ?",
      fields.summary ?? null,
      fields.rationale ?? null,
      at,
      decisionId,
    );
    store.audit("decision_revised", { decisionId, revision: row.revision + 1 }, identity);
  });
  return getDecision(store, decisionId, identity);
}

export function listDecisions(store: CommStore, identity: CommIdentity, groupRef: string): DecisionView[] {
  const group = requireGroup(store, groupRef, identity);
  return store
    .all<DecisionRow>("SELECT * FROM decisions WHERE group_id = ? ORDER BY created_at DESC", group.group_id)
    .map((row) => decisionView(store, row));
}
