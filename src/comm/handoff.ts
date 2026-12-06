// The orchestrator -> owner protocol: handoff.md.
//
// The orchestrator is the only writer. The YAML front matter and the prose
// summary are rendered from the same rows in one pass, so they cannot
// contradict each other. Publication is atomic: a failed write leaves the last
// valid file in place.

import { nowIso } from "../orchestrator/time.js";
import { atomicWriteFile, readText, writeIfMissing } from "../orchestrator/fsx.js";
import type { CommPaths } from "./paths.js";
import type { CommStore } from "./store.js";

export const HANDOFF_SCHEMA_VERSION = 1;

export const HANDOFF_SEED = `---
schema_version: 1
project_id: ""
updated_at: null
orchestrator:
  execution_state: offline
  phase: not_started
  current_objective: ""
summary:
  completed: []
  in_progress: []
  blocked: []
  next_actions: []
owner_requests: []
decisions: []
blockers: []
approval_requests: []
handoffs: []
---

# Orchestrator handoff

No work has been reported yet. Submit requests through \`owner.md\`.
`;

interface OwnerRow {
  readonly request_id: string;
  readonly status: string;
  readonly outcome: string | null;
  readonly received_at: string;
  readonly updated_at: string;
}

interface DecisionRow {
  readonly decision_id: string;
  readonly revision: number;
  readonly state: string;
  readonly subject: string;
  readonly summary: string | null;
  readonly rationale: string | null;
  readonly updated_at: string;
}

interface HandoffEntryRow {
  readonly entry_id: string;
  readonly kind: string;
  readonly payload_json: string;
  readonly status: string;
  readonly created_at: string;
}

export async function ensureHandoffFile(paths: CommPaths): Promise<boolean> {
  return writeIfMissing(paths.handoffFile, HANDOFF_SEED, { mode: 0o600 });
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function yamlOptional(value: string | null): string {
  return value === null ? "null" : JSON.stringify(value);
}

function collection(key: string, lines: readonly string[]): string[] {
  if (lines.length === 0) return [`${key}: []`];
  return [`${key}:`, ...lines];
}

export interface HandoffPublishResult {
  readonly path: string;
  readonly updatedAt: string;
  readonly ownerRequests: number;
  readonly decisions: number;
  readonly approvals: number;
  readonly handoffs: number;
}

/** Render the whole document from structured state and write it atomically. */
export async function publishHandoff(store: CommStore, paths: CommPaths): Promise<HandoffPublishResult> {
  const at = nowIso();
  const ownerRows = store.all<OwnerRow>(
    "SELECT request_id, status, outcome, received_at, updated_at FROM owner_requests ORDER BY received_at",
  );
  const decisionRows = store.all<DecisionRow>(
    "SELECT decision_id, revision, state, subject, summary, rationale, updated_at FROM decisions ORDER BY updated_at DESC LIMIT 100",
  );
  const escalated = decisionRows.filter((row) => row.state === "escalated");
  const entries = store.all<HandoffEntryRow>(
    "SELECT entry_id, kind, payload_json, status, created_at FROM handoff_entries WHERE kind IN ('agent_report','owner_request') ORDER BY created_at DESC LIMIT 20",
  );

  const ownerLines = ownerRows.map((row) => {
    const response = row.outcome === null ? "null" : yamlString(row.outcome);
    return [
      `  - id: ${yamlString(row.request_id)}`,
      `    status: ${yamlString(row.status)}`,
      `    received_at: ${yamlString(row.received_at)}`,
      `    updated_at: ${yamlString(row.updated_at)}`,
      `    response: ${response}`,
      `    relates_to: []`,
    ].join("\n");
  });

  const decisionLines = decisionRows.map((row) =>
    [
      `  - id: ${yamlString(row.decision_id)}`,
      `    revision: ${String(row.revision)}`,
      `    status: ${yamlString(row.state)}`,
      `    subject: ${yamlString(row.subject)}`,
      `    summary: ${yamlOptional(row.summary)}`,
      `    rationale: ${yamlOptional(row.rationale)}`,
      `    impact: []`,
      `    owner_request_id: null`,
    ].join("\n"),
  );

  const approvalLines = escalated.map((row) =>
    [
      `  - id: ${yamlString(`APR-${row.decision_id}`)}`,
      `    status: "open"`,
      `    subject: ${yamlString(row.subject)}`,
      `    decision_id: ${yamlString(row.decision_id)}`,
      `    decision_revision: ${String(row.revision)}`,
      `    question: ${yamlString("Owner decision required; the group escalated this decision.")}`,
      `    resolved_by: null`,
    ].join("\n"),
  );

  const handoffLines = entries.map((row) =>
    [
      `  - id: ${yamlString(row.entry_id)}`,
      `    type: ${yamlString(row.kind)}`,
      `    status: ${yamlString(row.status)}`,
      `    subject: ${yamlString(`${row.kind} ${row.entry_id}`)}`,
      `    message: ${yamlString(row.payload_json)}`,
      `    relates_to: []`,
    ].join("\n"),
  );

  const completed = ownerRows.filter((row) => row.outcome === "completed").map((row) => row.request_id);
  const yaml = [
    "---",
    `schema_version: ${String(HANDOFF_SCHEMA_VERSION)}`,
    `project_id: ${yamlString(store.projectId)}`,
    `updated_at: ${yamlString(at)}`,
    "orchestrator:",
    "  execution_state: offline",
    "  phase: coordinating",
    `  current_objective: ${yamlString("")}`,
    "summary:",
    `  completed: ${JSON.stringify(completed)}`,
    "  in_progress: []",
    `  blocked: ${JSON.stringify(escalated.map((row) => row.decision_id))}`,
    "  next_actions: []",
    ...collection("owner_requests", ownerLines),
    ...collection("decisions", decisionLines),
    "blockers: []",
    ...collection("approval_requests", approvalLines),
    ...collection("handoffs", handoffLines),
    "---",
  ].join("\n");

  const prose = [
    "",
    "# Orchestrator handoff",
    "",
    `Updated ${at}.`,
    "",
    "## Summary",
    "",
    `- Owner requests recorded: ${String(ownerRows.length)}`,
    `- Decisions recorded: ${String(decisionRows.length)}`,
    `- Open approvals: ${String(escalated.length)}`,
    "",
    "## Owner requests",
    "",
    ownerRows.length === 0
      ? "No owner requests recorded."
      : ownerRows.map((row) => `- \`${row.request_id}\` - ${row.status}${row.outcome === null ? "" : ` (${row.outcome})`}`).join("\n"),
    "",
    "## Decisions",
    "",
    decisionRows.length === 0
      ? "No decisions recorded."
      : decisionRows.map((row) => `- \`${row.decision_id}\` rev ${String(row.revision)} - ${row.state} - ${row.subject}`).join("\n"),
    "",
    "## Blockers",
    "",
    escalated.length === 0 ? "None." : escalated.map((row) => `- \`${row.decision_id}\` awaits an owner decision.`).join("\n"),
    "",
    "Submit requests through `owner.md`.",
    "",
  ].join("\n");

  await atomicWriteFile(paths.handoffFile, `${yaml}\n${prose}`, { mode: 0o600 });
  store.audit("handoff_published", {
    ownerRequests: ownerRows.length,
    decisions: decisionRows.length,
    approvals: escalated.length,
  });
  return {
    path: paths.handoffFile,
    updatedAt: at,
    ownerRequests: ownerRows.length,
    decisions: decisionRows.length,
    approvals: escalated.length,
    handoffs: entries.length,
  };
}

export interface HandoffHistory {
  readonly entries: readonly {
    readonly entryId: string;
    readonly kind: string;
    readonly status: string;
    readonly payload: unknown;
    readonly createdAt: string;
  }[];
  readonly text: string | null;
}

export function handoffHistory(store: CommStore, paths: CommPaths, limit = 100): HandoffHistory {
  const rows = store.all<HandoffEntryRow>(
    "SELECT entry_id, kind, payload_json, status, created_at FROM handoff_entries ORDER BY created_at DESC LIMIT ?",
    limit,
  );
  return {
    entries: rows.map((row) => {
      let payload: unknown = row.payload_json;
      try {
        payload = JSON.parse(row.payload_json);
      } catch {
        // Keep the raw text; a malformed historical payload is still reported.
      }
      return {
        entryId: row.entry_id,
        kind: row.kind,
        status: row.status,
        payload,
        createdAt: row.created_at,
      };
    }),
    text: null,
  };
}

export async function readHandoff(paths: CommPaths): Promise<string | null> {
  return readText(paths.handoffFile);
}
