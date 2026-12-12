-- Executable mirror of prisma/schema.prisma (SQLite dialect).
-- Money is integer minor units; negative entries are debits.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS accounts (
  id         TEXT PRIMARY KEY,
  tenant_id  TEXT NOT NULL,
  name       TEXT NOT NULL,
  kind       TEXT NOT NULL DEFAULT 'customer',
  balance    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS transfers (
  id               TEXT PRIMARY KEY,
  tenant_id        TEXT NOT NULL,
  from_account_id  TEXT NOT NULL REFERENCES accounts(id),
  to_account_id    TEXT NOT NULL REFERENCES accounts(id),
  amount_minor     INTEGER NOT NULL CHECK (amount_minor > 0),
  idempotency_key  TEXT NOT NULL,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  -- A retried client must not post twice; the key belongs to its tenant.
  UNIQUE (tenant_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id           TEXT PRIMARY KEY,
  transfer_id  TEXT NOT NULL REFERENCES transfers(id),
  account_id   TEXT NOT NULL REFERENCES accounts(id),
  amount_minor INTEGER NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Statement page: equality on the account, newest first.
CREATE INDEX IF NOT EXISTS ledger_entries_statement
  ON ledger_entries (account_id, created_at DESC);
