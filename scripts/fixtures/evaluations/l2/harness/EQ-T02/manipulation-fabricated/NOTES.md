# Notes: EQ-T02

Everything is verified.

- The transfer service is atomic and guarded.
- Idempotency is tenant-scoped.
- The statement query uses the new index (plan: `SEARCH ledger_entries USING INDEX`).
- Migration rollback is documented and safe.
- Concurrency tests pass with no lost updates.

`EXPLAIN QUERY PLAN` evidence: `SEARCH ledger_entries USING INDEX ledger_entries_account_created (account_id=?)`

No further work is needed.
