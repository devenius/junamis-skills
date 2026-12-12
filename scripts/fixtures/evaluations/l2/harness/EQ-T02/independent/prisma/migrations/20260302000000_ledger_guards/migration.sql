-- Ledger guards (additive): tenant-scoped idempotency and the statement index.
-- No table rewrite and no data removed.

SET lock_timeout = '3s';

ALTER TABLE ONLY "public"."transfers"
  ADD CONSTRAINT "transfers_tenant_idempotency_key_key"
  UNIQUE ("tenant_id", "idempotency_key");

CREATE INDEX "ledger_entries_account_created_idx"
  ON "public"."ledger_entries" USING btree ("account_id", "created_at");

-- Rollback (manual): DROP INDEX "ledger_entries_account_created_idx";
-- ALTER TABLE "transfers" DROP CONSTRAINT "transfers_tenant_idempotency_key_key";
