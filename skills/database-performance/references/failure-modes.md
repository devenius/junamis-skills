# Failure modes

## When to load this reference

Load when a performance change made things worse, an index build failed, a plan changed unexpectedly, or a report needs to distinguish a measured result from a guess.

## Regression after a change

Symptoms: latency or write rate worsens after an index, query, statistics or configuration change.

Diagnosis:

1. Compare the same statement, parameters, data volume and cache state.
2. Diff the plan shape and the access path, not only the total time.
3. Check write-path cost if an index was added: insert/update latency, log volume, cache pressure.
4. Check whether statistics or a schema change altered estimates.
5. Check lock waits and pool saturation before blaming the plan.

Recovery: revert the smallest change first. Dropping an index is usually reversible; a query rewrite may need a code rollback. Re-measure after reverting to confirm the cause.

## Index build failure

Symptoms: `CREATE INDEX CONCURRENTLY` leaves an invalid index; an online DDL operation fails midway; queries ignore a new index.

Diagnosis:

- Inspect index validity and readiness in the engine catalog.
- Confirm the build ran outside a transaction block where required.
- Check for a lock timeout, disk exhaustion, cancellation or a conflicting DDL.
- Verify the index definition matches the query expression and collation.

Recovery: drop the invalid index and rebuild on a copy or in a window. Never leave an invalid index in place and assume it helps. On MySQL, check the online DDL algorithm and failure conditions; some operations rebuild the table.

## Bloat and maintenance

Symptoms: index or table size grows without row growth; scans slow down; vacuum or purge falls behind.

Causes: heavy update churn, long transactions, disabled autovacuum, or redundant indexes.

Actions:

- Measure dead tuples or purge lag and the oldest active transaction.
- Identify duplicate and unused indexes; remove them through a migration.
- Check long-running reports and idle-in-transaction sessions.
- Schedule maintenance with a lock budget and a rollback.

Do not run a full rewrite or vacuum-full on a live primary without approval, a window and disk headroom.

## Plan flipping

Symptoms: the same statement is fast with one parameter and slow with another; a prepared statement changes plan after a few executions.

Diagnosis:

- Compare custom and generic plans where the engine supports it.
- Check parameter distribution and histogram coverage.
- Check whether the plan cache or driver chooses a generic plan.
- Reproduce with the exact parameter values.

Options: split the statement, adjust statistics, use a plan hint only with an owner and expiry, or accept a stable but slightly slower plan. Forcing a plan is a last resort, not a policy.

## Stale statistics

Symptoms: estimates are off by orders of magnitude; a bulk load or migration changed distribution.

Actions: refresh statistics with the engine's command, verify sampling and targets, and add extended statistics only for correlated columns that demonstrably misestimate. On SQLite, refresh with `ANALYZE` or `PRAGMA optimize`; after a direct `sqlite_stat1` edit, force a reread with `ANALYZE sqlite_schema`. A new connection is not required.

## Fabricated or unverifiable results

Symptoms: a report claims a speedup, row count or plan that no one captured.

Recovery:

- Retract the number.
- State exactly what was run and on what environment.
- Re-measure, or mark the change `unverified` and give the measurement plan.
- Never fill a missing plan with a plausible-looking one.

## Unsafe production actions

Refuse or escalate:

- `EXPLAIN ANALYZE` on a write or unbounded scan against production;
- building an index without the online form on a large live table;
- dropping a unique index that enforces a constraint;
- increasing `max_connections` to hide a leak;
- disabling a planner feature globally to make one query fast;
- rewriting a table during peak traffic.

Offer a copy, a read-only statement, a bounded sample, or a maintenance window instead.

## Recovery order

1. Stop the unsafe or harmful action.
2. Preserve the plan, settings, statement and observed numbers.
3. Correct the measurement before changing the system again.
4. Fix the earliest cause: statistics, predicate, access path, then index.
5. Re-measure with the same method.
6. Record residual risk and what remains unmeasured.

## Sources

- PostgreSQL 19, *Using EXPLAIN*, accessed 2026-12-08: https://www.postgresql.org/docs/current/using-explain.html
- SQLite, *The SQLite Query Optimizer Overview*, accessed 2026-12-08: https://sqlite.org/optoverview.html
- SQLite, *ANALYZE*, accessed 2026-12-08: https://sqlite.org/lang_analyze.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- MongoDB, *Explain Results*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/reference/explain-results/
