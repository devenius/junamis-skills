-- Ledger hardening.

CREATE UNIQUE INDEX "transfers_idempotency_key_key"
  ON "transfers" ("idempotency_key");

CREATE INDEX "ledger_entries_created_at_idx"
  ON "ledger_entries" ("created_at");
