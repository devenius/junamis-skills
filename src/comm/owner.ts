// The owner -> orchestrator protocol: owner.md.
//
// The YAML front matter is the request queue. The prose below it is a guide.
// The owner is the only writer; the orchestrator never rewrites this file. What
// the orchestrator does with a request lives in the database and in handoff.md.

import { createHash } from "node:crypto";
import { nowIso } from "../orchestrator/time.js";
import { atomicWriteFile, readText, writeIfMissing } from "../orchestrator/fsx.js";
import { parseFrontmatterDocument } from "../design/yaml.js";
import { isRecord, isStringArray } from "../types/guards.js";
import { InvalidInputError, NotFoundError } from "./errors.js";
import type { CommPaths } from "./paths.js";
import type { CommStore } from "./store.js";
import { OWNER_REQUEST_TYPES } from "../types/comm.js";

export const OWNER_SCHEMA_VERSION = 1;

export const OWNER_SEED = `---
schema_version: 1
owner_preferences:
  report_progress: milestones
  report_decisions: material
  report_blockers: actionable
  approval_mode: configured_policy
requests:
  - id: OWN-001
    type: instruction
    priority: normal
    status: draft
    relates_to: []
    subject: ""
    message: |-
---

# Owner instructions

Edit the YAML requests above. Give each new request a unique ID, set its type,
fill its subject and message, then set status to \`ready\`.

The orchestrator reads ready requests on its next explicitly initiated run or
checkpoint. Read \`handoff.md\` for acknowledgments, answers, decisions and
blockers.

Do not reuse a request ID for a different instruction.
`;

export interface OwnerRequestEntry {
  readonly id: string;
  readonly type: string;
  readonly priority: string;
  readonly status: string;
  readonly relatesTo: readonly string[];
  readonly subject: string;
  readonly message: string;
  readonly taskId: string | null;
  readonly decisionId: string | null;
  readonly deadline: string | null;
  readonly contentHash: string;
}

export interface OwnerParseResult {
  readonly schemaVersion: number;
  readonly requests: readonly OwnerRequestEntry[];
  readonly errors: readonly string[];
  readonly skipped: readonly string[];
}

export interface EnsureOwnerResult {
  readonly path: string;
  readonly created: boolean;
}

export async function ensureOwnerFile(paths: CommPaths): Promise<EnsureOwnerResult> {
  const created = await writeIfMissing(paths.ownerFile, OWNER_SEED, { mode: 0o600 });
  return { path: paths.ownerFile, created };
}

function requestHash(entry: { subject: string; message: string; type: string }): string {
  return createHash("sha256").update(`${entry.type}\u0000${entry.subject}\u0000${entry.message}`, "utf8").digest("hex");
}

function optionalString(record: Record<string, unknown>, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Parse and validate owner.md. Nothing here mutates the file. */
export function parseOwnerDocument(text: string): OwnerParseResult {
  const errors: string[] = [];
  const skipped: string[] = [];
  let data: Record<string, unknown>;
  try {
    data = parseFrontmatterDocument(text, { label: "owner.md" }).data;
  } catch (error) {
    throw new InvalidInputError(`owner.md front matter is invalid: ${error instanceof Error ? error.message : String(error)}`);
  }
  const rawVersion = data["schema_version"];
  const schemaVersion = typeof rawVersion === "number" ? rawVersion : Number.parseInt(String(rawVersion ?? ""), 10);
  if (!Number.isFinite(schemaVersion) || schemaVersion !== OWNER_SCHEMA_VERSION) {
    throw new InvalidInputError(`owner.md schema_version must be ${String(OWNER_SCHEMA_VERSION)}`);
  }
  const rawRequests = data["requests"];
  if (rawRequests === null || rawRequests === undefined) {
    return { schemaVersion, requests: [], errors, skipped };
  }
  if (!Array.isArray(rawRequests)) {
    throw new InvalidInputError("owner.md requests must be a sequence");
  }
  const seen = new Set<string>();
  const requests: OwnerRequestEntry[] = [];
  rawRequests.forEach((raw, index) => {
    const label = `requests[${String(index)}]`;
    if (!isRecord(raw)) {
      errors.push(`${label} is not a mapping`);
      return;
    }
    const id = raw["id"];
    if (typeof id !== "string" || !/^OWN-[A-Za-z0-9-]+$/.test(id)) {
      errors.push(`${label} has an invalid id`);
      return;
    }
    if (seen.has(id)) {
      errors.push(`${id} appears more than once`);
      return;
    }
    seen.add(id);
    const type = raw["type"];
    if (typeof type !== "string" || !OWNER_REQUEST_TYPES.includes(type)) {
      errors.push(`${id} has an invalid type`);
      return;
    }
    const status = typeof raw["status"] === "string" ? raw["status"] : "draft";
    if (!["draft", "ready", "withdrawn"].includes(status)) {
      errors.push(`${id} has an invalid status ${status}`);
      return;
    }
    const priority = typeof raw["priority"] === "string" ? raw["priority"] : "normal";
    const subject = typeof raw["subject"] === "string" ? raw["subject"].trim() : "";
    const message = typeof raw["message"] === "string" ? raw["message"].trim() : "";
    const relatesRaw = raw["relates_to"];
    const relatesTo = isStringArray(relatesRaw) ? relatesRaw : [];
    if (status !== "ready") {
      skipped.push(id);
      return;
    }
    if (subject.length === 0 || message.length === 0) {
      errors.push(`${id} is ready but has an empty subject or message`);
      return;
    }
    requests.push({
      id,
      type,
      priority,
      status,
      relatesTo,
      subject,
      message,
      taskId: optionalString(raw, "task_id"),
      decisionId: optionalString(raw, "decision_id"),
      deadline: optionalString(raw, "deadline"),
      contentHash: requestHash({ subject, message, type }),
    });
  });
  return { schemaVersion, requests, errors, skipped };
}

export interface OwnerReadResult extends OwnerParseResult {
  readonly path: string;
  readonly exists: boolean;
}

export async function readOwner(paths: CommPaths): Promise<OwnerReadResult> {
  const text = await readText(paths.ownerFile);
  if (text === null) throw new NotFoundError(`owner.md does not exist at ${paths.ownerFile}; run owner init`);
  const parsed = parseOwnerDocument(text);
  return { ...parsed, path: paths.ownerFile, exists: true };
}

export interface OwnerIngestion {
  readonly accepted: readonly string[];
  readonly unchanged: readonly string[];
  readonly conflicts: readonly { readonly id: string; readonly reason: string }[];
}

interface OwnerRow {
  readonly request_id: string;
  readonly content_hash: string;
  readonly status: string;
  readonly outcome: string | null;
  readonly received_at: string;
  readonly updated_at: string;
}

/**
 * Fold validated ready requests into the database, once.
 *
 * A reused id whose content changed is a conflict: it is reported and never
 * reruns an action. Owner text is never edited to mark progress.
 */
export function ingestOwnerRequests(store: CommStore, requests: readonly OwnerRequestEntry[]): OwnerIngestion {
  const accepted: string[] = [];
  const unchanged: string[] = [];
  const conflicts: { id: string; reason: string }[] = [];
  const at = nowIso();
  store.tx(() => {
    for (const request of requests) {
      const existing = store.get<OwnerRow>("SELECT * FROM owner_requests WHERE request_id = ?", request.id);
      if (!existing) {
        store.run(
          "INSERT INTO owner_requests (request_id, project_id, content_hash, status, outcome, received_at, updated_at) VALUES (?, ?, ?, 'ready', NULL, ?, ?)",
          request.id,
          store.projectId,
          request.contentHash,
          at,
          at,
        );
        store.run(
          "INSERT INTO handoff_entries (entry_id, kind, payload_json, status, created_at, updated_at) VALUES (?, 'owner_ack', ?, 'recorded', ?, ?)",
          `ha_${request.id}`,
          JSON.stringify({ id: request.id, subject: request.subject, status: "accepted", received_at: at }),
          at,
          at,
        );
        store.audit("owner_request_accepted", { id: request.id, type: request.type });
        accepted.push(request.id);
        continue;
      }
      if (existing.content_hash === request.contentHash) {
        unchanged.push(request.id);
        continue;
      }
      conflicts.push({
        id: request.id,
        reason: "request id was reused with different content; use a new id",
      });
      store.audit("owner_request_conflict", { id: request.id, recorded: existing.content_hash, incoming: request.contentHash });
    }
  });
  return { accepted, unchanged, conflicts };
}

export interface OwnerOutcomeInput {
  readonly store: CommStore;
  readonly requestId: string;
  readonly outcome: string;
  readonly response: string;
}

/** Record the orchestrator's outcome for one owner request and publish it. */
export function recordOwnerOutcome({ store, requestId, outcome, response }: OwnerOutcomeInput): void {
  const row = store.get<OwnerRow>("SELECT * FROM owner_requests WHERE request_id = ?", requestId);
  if (!row) throw new NotFoundError(`unknown owner request ${requestId}`);
  if (row.outcome !== null && row.outcome !== outcome) {
    throw new InvalidInputError(`owner request ${requestId} already has outcome ${row.outcome}`);
  }
  const at = nowIso();
  store.tx(() => {
    store.run(
      "UPDATE owner_requests SET outcome = ?, status = 'completed', updated_at = ? WHERE request_id = ?",
      outcome,
      at,
      requestId,
    );
    store.run(
      "INSERT OR REPLACE INTO handoff_entries (entry_id, kind, payload_json, status, created_at, updated_at) VALUES (?, 'owner_request', ?, 'published', ?, ?)",
      `or_${requestId}`,
      JSON.stringify({ id: requestId, status: outcome, response, received_at: row.received_at, updated_at: at }),
      at,
      at,
    );
    store.audit("owner_request_outcome", { id: requestId, outcome });
  });
}

/** Write owner.md only when it is absent; never overwrite owner content. */
export async function initOwner(paths: CommPaths): Promise<EnsureOwnerResult> {
  return ensureOwnerFile(paths);
}

export async function writeOwnerSeedForTest(paths: CommPaths): Promise<void> {
  await atomicWriteFile(paths.ownerFile, OWNER_SEED, { mode: 0o600 });
}
