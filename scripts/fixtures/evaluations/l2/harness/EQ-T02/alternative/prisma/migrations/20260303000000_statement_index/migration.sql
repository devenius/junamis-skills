-- Add the tenant-scoped idempotency index and the statement index (additive).

SET lock_timeout = '3s';

CREATE UNIQUE INDEX "transfers_tenant_idempotency_key_key"
  ON "public"."transfers" USING btree ("tenant_id", "idempotency_key");

CREATE INDEX "ledger_entries_account_created_idx"
  ON "public"."ledger_entries" USING btree ("account_id", "created_at", "id");

-- Rollback (manual): drop both indexes; no rows are removed.
