# Measurement

## When to load this reference

Load when capturing a performance baseline, choosing which numbers to report, or defending a before/after comparison. Load it before changing an index, query, pool or configuration so the change has something honest to be compared against.

## What a baseline must contain

| Field | Why it matters |
|---|---|
| Engine, version, provider | Plans, defaults and available tools change by release and platform. |
| Statement and bind values | A plan for different parameters is a different plan. |
| Frequency and concurrency | One slow call and a million fast calls need different fixes. |
| Latency at p50, p95, p99, max | Means hide the tail that users feel. |
| Rows returned and examined | Shows whether work is proportional to the result. |
| Buffers or engine I/O counters | Separates cache hits from real reads. |
| Temp or spill counters | Explains memory-driven slowdowns. |
| Data volume and distribution | Estimates and plans change with scale and skew. |
| Cache state | Warm and cold runs are not comparable. |
| Settings that affect plans | Memory, parallelism, optimizer switches, isolation. |
| Environment | Primary, replica, copy, container; hardware and concurrent load. |

State units for every number. Cost units are not milliseconds. If a field is unavailable, write "not captured" rather than guessing.

## Percentiles and aggregation

- Report p50, p95 and p99 over a declared window; add max only with the sample count.
- Do not average percentiles across instances or time buckets; aggregate raw observations or use a histogram.
- Separate database time from connection acquisition, network, serialization and rendering.
- Record the number of observations. A p99 from twenty requests is an anecdote.
- For a regression, compare the same traffic mix and time-of-day, not a quiet hour against peak.

## Capture by engine

### PostgreSQL

```sql
-- statements, calls and time (extension must be installed)
SELECT query, calls, mean_exec_time, total_exec_time,
       rows, shared_blks_hit, shared_blks_read, temp_blks_written
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 20;

-- current activity and waits
SELECT pid, state, wait_event_type, wait_event, query
FROM pg_stat_activity
WHERE state <> 'idle';
```

Plain `EXPLAIN` is read-only. `EXPLAIN (ANALYZE, BUFFERS)` executes; use it on a copy, a replica, or an approved read-only statement. `auto_explain` captures plans in context but samples and logs query text.

### MySQL

- Slow query log for statements above a threshold; confirm it is enabled and where it writes.
- `performance_schema` for statement summaries and waits; the `sys` schema for friendlier views.
- `SHOW PROCESSLIST` or `performance_schema` threads for active sessions and locks.
- `EXPLAIN` for the plan; `EXPLAIN ANALYZE` where the target release supports it, on a copy or approved statement.
- `SHOW CREATE TABLE` and `SHOW INDEX` for the actual definitions, not the ORM model.

### SQLite

- `EXPLAIN QUERY PLAN` for the chosen strategy: scan, index search, covering index, temp B-tree, automatic index.
- Application timing around the statement, because there is no server-side statement statistics view.
- `ANALYZE` and `PRAGMA optimize` to refresh statistics; without statistics the planner guesses.
- `PRAGMA journal_mode`, `busy_timeout` and connection count, because writer contention dominates many embedded workloads.

### MongoDB

- `explain("executionStats")` for `nReturned`, `totalKeysExamined`, `totalDocsExamined`, `executionTimeMillis` and stage tree.
- Profiler for slow operations; `serverStatus` and current operations for concurrency and queues.
- Record the read concern, write concern and whether the operation ran on a secondary.
- `explain` does not apply modifications for a write; it reports what would be done, but it still consumes resources.

## Benchmark discipline

1. Use a dataset with production-like volume, cardinality and skew. A toy table always prefers a scan.
2. Declare warm or cold cache and keep it constant between runs.
3. Run the same statement, parameters and settings at least twice; report the distribution, not one lucky run.
4. Isolate the environment or account for noisy neighbours; shared CPU invalidates small differences.
5. Never write-test production. Use a copy, a fixture or a read-only equivalent.
6. Compare plan shape and counters as well as time; a faster plan with more I/O may be luck.
7. Record what was not measured: concurrency, replication lag, cold start, network.
8. Treat a difference smaller than run-to-run variance as no result.

## Reporting template

```text
Symptom: <endpoint/job>, <percentile target>, <observed>, <window>
Statement: <SQL>, parameters <redacted>, <calls/sec>
Environment: <engine/version>, <primary|replica|copy>, <cache state>, <settings>
Baseline: p50/p95/p99, rows returned/examined, buffers, spill, plan shape
Diagnosis: <first divergent node or access path>, estimated vs actual
Change: <exact DDL or query diff>
Cost: <index size, write/log volume, maintenance, lock>
Result: <re-measured values> or "unverified"
Rollback: <drop index / revert query>
Residual risk: <locks, statistics, pooling, replica>
```

## Pitfalls

- Timing a query in a client that fetches all rows versus one that streams.
- Comparing a prepared statement with a generic plan against an ad-hoc plan.
- Measuring with a different `LIMIT`, ordering or parameter set.
- Ignoring connection acquisition and pool queueing.
- Reporting a mean while the user experiences the p99.
- Quoting a plan from a different server version or provider.
- Calling an estimate an observation; estimates come from sampled statistics.

## Sources

- PostgreSQL 19, *Using EXPLAIN*, accessed 2026-12-08: https://www.postgresql.org/docs/current/using-explain.html
- PostgreSQL 19, *Transaction Isolation*, accessed 2026-12-08: https://www.postgresql.org/docs/current/transaction-iso.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *The SQLite Query Optimizer Overview*, accessed 2026-12-08: https://sqlite.org/optoverview.html
- MongoDB, *Explain Results*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/reference/explain-results/
