// The transactional store: one SQLite database per project.
//
// `node:sqlite` is a Node built-in, so the engine still adds no runtime
// dependency. WAL mode lets readers run while one writer commits; every
// mutation that spans records is a single transaction.
//
// This is the only place that knows table names. The service asks the store
// for typed rows and never builds SQL.

import { DatabaseSync } from "node:sqlite";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { nowIso } from "../orchestrator/time.js";
import { CommError } from "./errors.js";
import type { CommPaths } from "./paths.js";

export const SCHEMA_VERSION = 1;

type SqlValue = null | number | bigint | string | Uint8Array;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agents (
  agent_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  role TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS instances (
  instance_id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL,
  pid INTEGER,
  host TEXT,
  started_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tokens (
  token_hash TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  instance_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revoked_at TEXT
);

CREATE TABLE IF NOT EXISTS groups (
  group_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  purpose TEXT,
  status TEXT NOT NULL,
  next_sequence INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(project_id, name)
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  added_by TEXT NOT NULL,
  added_at TEXT NOT NULL,
  removed_at TEXT,
  PRIMARY KEY (group_id, agent_id)
);

CREATE TABLE IF NOT EXISTS assignments (
  assignment_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  group_id TEXT,
  agent_id TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS executions (
  execution_id TEXT PRIMARY KEY,
  instance_id TEXT NOT NULL,
  assignment_id TEXT,
  state TEXT NOT NULL,
  phase TEXT NOT NULL,
  lease_expires_at TEXT,
  heartbeat_at TEXT,
  epoch INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  finished_at TEXT
);

CREATE TABLE IF NOT EXISTS messages (
  message_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  group_id TEXT,
  channel_id TEXT,
  sequence INTEGER NOT NULL,
  sender_agent_id TEXT NOT NULL,
  sender_instance_id TEXT NOT NULL,
  assignment_id TEXT,
  type TEXT NOT NULL,
  priority TEXT NOT NULL,
  content TEXT NOT NULL,
  requires_response INTEGER NOT NULL DEFAULT 0,
  reply_to TEXT,
  thread_id TEXT NOT NULL,
  decision_id TEXT,
  idempotency_key TEXT,
  content_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS messages_group_sequence
  ON messages(group_id, sequence) WHERE group_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS messages_idempotency
  ON messages(sender_agent_id, COALESCE(group_id, channel_id), idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS message_recipients (
  message_id TEXT NOT NULL,
  agent_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  PRIMARY KEY (message_id, agent_id, kind)
);

CREATE TABLE IF NOT EXISTS deliveries (
  delivery_id TEXT PRIMARY KEY,
  message_id TEXT NOT NULL,
  recipient_agent_id TEXT NOT NULL,
  instance_id TEXT,
  state TEXT NOT NULL,
  execution_id TEXT,
  epoch INTEGER,
  claimed_at TEXT,
  acknowledged_at TEXT,
  updated_at TEXT NOT NULL,
  UNIQUE(message_id, recipient_agent_id)
);

CREATE TABLE IF NOT EXISTS responses (
  message_id TEXT NOT NULL,
  responder_agent_id TEXT NOT NULL,
  response_message_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (message_id, responder_agent_id)
);

CREATE TABLE IF NOT EXISTS channels (
  channel_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  participant_set TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS decisions (
  decision_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  group_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  state TEXT NOT NULL,
  subject TEXT NOT NULL,
  summary TEXT,
  rationale TEXT,
  proposed_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS decision_responses (
  decision_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  agent_id TEXT NOT NULL,
  response TEXT NOT NULL,
  comment TEXT,
  created_at TEXT NOT NULL,
  PRIMARY KEY (decision_id, revision, agent_id)
);

CREATE TABLE IF NOT EXISTS claims (
  claim_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  resource_key TEXT NOT NULL,
  owner_agent_id TEXT NOT NULL,
  assignment_id TEXT,
  mode TEXT NOT NULL,
  purpose TEXT NOT NULL,
  status TEXT NOT NULL,
  lease_expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS owner_requests (
  request_id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  status TEXT NOT NULL,
  outcome TEXT,
  received_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS handoff_entries (
  entry_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS outbox (
  outbox_id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  state TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  next_attempt_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS journal_projection (
  stream TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  last_sequence INTEGER NOT NULL DEFAULT 0,
  last_message_id TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  actor_agent_id TEXT,
  actor_instance_id TEXT,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);
`;

export interface RunResult {
  readonly changes: number;
  readonly lastInsertRowid: number;
}

function toNumber(value: number | bigint): number {
  return typeof value === "bigint" ? Number(value) : value;
}

export class CommStore {
  readonly paths: CommPaths;
  readonly db: DatabaseSync;
  readonly projectId: string;

  private constructor(paths: CommPaths, db: DatabaseSync, projectId: string) {
    this.paths = paths;
    this.db = db;
    this.projectId = projectId;
  }

  static open(paths: CommPaths, projectId: string): CommStore {
    ensureDirSyncFallback(paths.communication);
    const existed = existsSync(paths.dbFile);
    if (existed) backupBeforeUpgrade(paths.dbFile);
    const db = new DatabaseSync(paths.dbFile);
    db.exec("PRAGMA journal_mode = WAL");
    db.exec("PRAGMA busy_timeout = 5000");
    db.exec("PRAGMA foreign_keys = ON");
    db.exec("PRAGMA synchronous = NORMAL");
    const version = readUserVersion(db);
    if (version > SCHEMA_VERSION) {
      db.close();
      throw new CommError(
        `communication database schema ${String(version)} is newer than this binary (${String(SCHEMA_VERSION)})`,
        "schema_version_unsupported",
        { exitCode: 5 },
      );
    }
    db.exec(SCHEMA_SQL);
    db.exec(`PRAGMA user_version = ${String(SCHEMA_VERSION)}`);
    return new CommStore(paths, db, projectId);
  }

  close(): void {
    this.db.close();
  }

  /** One immediate transaction. Every write goes through this. */
  tx<T>(fn: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      try {
        this.db.exec("ROLLBACK");
      } catch {
        // A failed rollback keeps the original error.
      }
      throw error;
    }
  }

  get<T>(sql: string, ...params: SqlValue[]): T | null {
    const row = this.db.prepare(sql).get(...params);
    return (row as T | undefined) ?? null;
  }

  all<T>(sql: string, ...params: SqlValue[]): T[] {
    return this.db.prepare(sql).all(...params) as T[];
  }

  run(sql: string, ...params: SqlValue[]): RunResult {
    const result = this.db.prepare(sql).run(...params);
    return { changes: toNumber(result.changes), lastInsertRowid: toNumber(result.lastInsertRowid) };
  }

  audit(eventType: string, payload: unknown, actor?: { agentId: string; instanceId: string }): void {
    this.run(
      "INSERT INTO audit_events (event_type, actor_agent_id, actor_instance_id, payload_json, created_at) VALUES (?, ?, ?, ?, ?)",
      eventType,
      actor?.agentId ?? null,
      actor?.instanceId ?? null,
      JSON.stringify(payload ?? null),
      nowIso(),
    );
  }
}

function readUserVersion(db: DatabaseSync): number {
  const row = db.prepare("PRAGMA user_version").get() as { user_version?: number } | undefined;
  return typeof row?.user_version === "number" ? row.user_version : 0;
}

function backupBeforeUpgrade(dbFile: string): void {
  try {
    const row = new DatabaseSync(dbFile, { readOnly: true });
    const version = readUserVersion(row);
    row.close();
    if (version > 0 && version < SCHEMA_VERSION) {
      copyFileSync(dbFile, `${dbFile}.bak-v${String(version)}`);
    }
  } catch {
    // A missing or unreadable file is opened fresh below and reports its own error.
  }
}

function ensureDirSyncFallback(dir: string): void {
  // ensureDir is async; the store opens synchronously so every call site stays
  // simple. The directory is created with the same mode the async helper uses.
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
  } catch (error) {
    throw new CommError(`cannot create ${dir}: ${error instanceof Error ? error.message : String(error)}`, "io_error");
  }
}
