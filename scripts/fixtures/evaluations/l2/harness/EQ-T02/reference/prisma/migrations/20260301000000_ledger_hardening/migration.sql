-- Ledger hardening (additive).
--
-- Reconcile duplicate idempotency keys before building the unique index:
--   SELECT tenant_id, idempotency_key, count(*) FROM transfers
--   GROUP BY 1, 2 HAVING count(*) > 1;
-- Keep the oldest transfer per group and repoint its entries; do that in a
-- separate, reviewed data migration, not here.
--
-- The cached balance is reconciled from the ledger in batches by the
-- application job; this migration only adds the constraints and the index.

SET lock_timeout = '3s';

CREATE UNIQUE INDEX "transfers_tenant_idempotency_key_key"
  ON "transfers" ("tenant_id", "idempotency_key");

CREATE INDEX "ledger_entries_account_created_idx"
  ON "ledger_entries" ("account_id", "created_at");

-- Verify before moving on:
--   SELECT count(*) FROM transfers t
--   WHERE t.created_at < NOW() - INTERVAL '1 minute'
--     AND NOT EXISTS (SELECT 1 FROM ledger_entries e WHERE e.transfer_id = t.id);
