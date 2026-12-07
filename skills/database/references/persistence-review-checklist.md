# Persistence review checklist

Use for a broad review of an existing database layer. Work concern by concern, collect evidence, and report severity. Do not turn the review into an unsolicited migration.

## How to run the review

1. Confirm engine, version, topology and access paths.
2. Capture a baseline: schema inventory, largest objects, query timings, error rate, restore evidence.
3. Walk the checklist; for each item record `pass`, `risk`, `fail` or `unknown` with evidence.
4. Rank findings by impact and reversibility. Data loss and security exposure outrank performance.
5. Propose the smallest safe next action per finding. Separate "must fix before launch" from "improve later".

Never record `pass` from memory or documentation. Point to the query, plan, config or test that proves it.

## Modeling and constraints

- Primary keys are stable, unique and not reused.
- Foreign keys and uniqueness are enforced by the database where the invariant is real.
- Nullable columns express genuine optionality, not missing defaults.
- Types match the domain: precision for money, range for counters, time zone policy for timestamps, bounded length for identifiers.
- Cascading deletes are intentional and reviewed; they can erase more than expected.
- Soft-delete columns have a consistent query policy; partial indexes exclude deleted rows where supported.
- Tenant keys appear in every tenant-scoped table and unique constraint.

## Migrations

- Exactly one migration tool, with a versioned history and no hand-edited applied files.
- Migrations have a clear expand/contract path for breaking changes.
- Large backfills run as separate, batched, resumable jobs.
- A rollback note exists and states irreversible data loss honestly.
- Migration ordering is part of the deploy procedure and has an abort condition.

## Performance

- Slow-query data exists and covers the real access patterns, not just averages.
- Plans for top queries are inspected for sequential scans, bad estimates and excessive sorts.
- Indexes match query predicates and ordering; unused and duplicate indexes are identified.
- Write cost and storage cost of every index are known.
- Connection pool size and timeout match the engine limit and the deployment replica count.
- N+1 access from the application layer is measured, not assumed.
- Batch jobs are throttled and do not starve interactive traffic.

## Reliability and operations

- Backup schedule exists and the last restore was actually rehearsed, with a date.
- RPO/RTO are stated and tested, including failover where applicable.
- Replication lag is monitored and has an alert threshold.
- Disk, WAL/binlog and connection growth have headroom for failover and restore.
- Maintenance operations (vacuum, analyze, compaction, reindex) are scheduled and observed.
- Upgrade path and engine end-of-life date are known.
- On-call ownership and escalation for the database are explicit.

## Security

- Application, migration and analytics roles are separate and least-privileged.
- No shared superuser credential; credentials rotate and are stored as secrets.
- Encryption in transit and at rest is enabled where required.
- Tenant isolation is enforced in the data layer, not only by application filters.
- Sensitive columns are classified; access is audited where regulation requires it.
- Backups, replicas and query logs are protected to the same standard as the primary.
- Public network exposure is intentional and restricted.

## Transactions and consistency

- Transaction boundaries match business operations and are as short as practical.
- Isolation level is chosen deliberately and its anomalies are understood.
- Retry logic exists for serialization failures and deadlocks, with a bounded attempt count and idempotency.
- Long-running transactions and idle-in-transaction sessions are detected.
- Cross-service consistency has a stated pattern (outbox, saga, reconciliation), not an assumption of distributed atomicity.

## Reporting

For each finding give: id, severity, concern, evidence, impact, smallest safe action, and whether it blocks launch. Mark unknowns explicitly and list the check that would resolve them. Do not claim a restore, failover or benchmark succeeded unless it was run.
