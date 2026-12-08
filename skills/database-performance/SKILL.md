---
name: database-performance
description: "Use when a query, index set, connection pool or database access pattern must be measured and improved: capturing a baseline at percentiles, reading plan nodes and estimate-versus-actual rows, diagnosing access paths and statistics, designing costed indexes, sizing pools, and detecting regressions. Engine-neutral method; defers engine syntax and internals to the engine skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: database
  category: data-persistence
  kind: capability
---

# Database performance

## Purpose and activation

Own measurement-driven database performance: establish a baseline, read the plan, locate the first expensive access path or estimate, design the smallest change with its write and storage cost, and detect regressions. The deliverable is evidence plus one costed recommendation, not a pile of indexes.

Activate when:

- a query or endpoint regressed after data growth, a deploy or a statistics change;
- a table has many indexes and writes are slow;
- a plan uses a scan despite an index, or a join spills to disk;
- a composite-index column order is disputed;
- the application exhausts connections or waits on pool acquisition;
- a change needs a before/after comparison and a rollback.

Do not activate for a wrong result, a schema invariant, isolation semantics, or backup and failover. Those are separate capabilities even when the symptom is latency.

## When not to use

| Concern | Use instead |
|---|---|
| Incorrect totals, duplicates or missing rows | `database-modeling` or the application correctness path |
| Deadlocks, lock waits, write skew, retry policy | `database-transactions` |
| A schema change, backfill or online index rollout | `database-migrations` |
| Backup, restore, replication or failover | `database-reliability` |
| Roles, RLS or connection authentication | `database-security` |
| N+1, batching or repository shape in the application | `backend-data-access` |
| End-to-end request latency including cache and network | `backend-performance` |
| Engine plan syntax and internals | `postgresql-queries`; `mysql-performance`, `sqlite-concurrency`, `mongodb-queries` (planned) |
| A general benchmark harness | `performance` and `testing-load` |

## Project discovery

Record evidence before proposing anything. Do not infer the engine, version or workload from the query text.

| Area | Evidence to collect |
|---|---|
| Engine, driver, versions | Server major/minor, provider, driver or ORM version, extensions, compatibility mode; version query output. |
| Symptom | Endpoint or job, observed percentile latency, time window, user-visible versus database time. |
| Exact statement | SQL after ORM expansion, bind values, prepared or ad-hoc, transaction wrapper, `LIMIT` and ordering. |
| Frequency | Calls per second, rows returned per call, whether one slow call or millions of fast calls dominates. |
| Plan | `EXPLAIN` or `EXPLAIN ANALYZE` output, settings, cache state, whether the statement was read-only. |
| Data shape | Row estimates, distinct and null counts, correlation, skew, growth and retention. |
| Indexes | Definitions, columns, order, predicate, size, usage counters, duplicates, invalid entries. |
| Concurrency | Active sessions, wait events, lock waits, pool saturation, long or idle transactions. |
| Environment | Primary, replica, restored copy or container; hardware, storage, concurrent load, warm or cold cache. |
| Acceptance | The observation that counts as fixed, measured the same way twice. |

### Evidence capture by engine

| Engine | Baseline tools | Plan form |
|---|---|---|
| PostgreSQL | `pg_stat_statements`, `auto_explain`, `pg_stat_activity`, `pg_locks` | `EXPLAIN`, `EXPLAIN (ANALYZE, BUFFERS)`; `GENERIC_PLAN` on 16+ |
| MySQL | Slow query log, `performance_schema`, `sys` schema, `SHOW PROCESSLIST` | `EXPLAIN`, `EXPLAIN FORMAT=JSON`; `EXPLAIN ANALYZE` where supported |
| SQLite | Statement profiler, application timing, `PRAGMA optimize` | `EXPLAIN QUERY PLAN` |
| MongoDB | Profiler, `serverStatus`, current operations | `explain("executionStats")`, `totalKeysExamined`, `totalDocsExamined`, `nReturned` |

Version-gate every option. `EXPLAIN (GENERIC_PLAN)` is PostgreSQL 16 and later; MySQL `EXPLAIN ANALYZE` and SQLite features vary by release; MongoDB explain fields change by server version. Tenant and platform restrictions may remove a tool entirely.

## Workflow

1. **Define the symptom and budget.** Get the endpoint or job, the percentile target, the observed latency and the window. Separate database time from queueing, network and rendering.
2. **Identify the exact statement and parameters.** Recover the SQL after ORM expansion. Bind values matter; a plan for one tenant may differ from another.
3. **Capture a safe baseline.** Record plan, latency at percentiles, rows examined and returned, buffers or equivalent, temp spill, data volume, settings and cache state.
4. **Read the plan for the first expensive node.** Walk top-down for shape and bottom-up for cost. Compare estimated to actual rows and multiply by loops.
5. **Check the index set and statistics.** List indexes with columns, order, predicate, size and usage. Detect redundancy before adding anything.
6. **Form one hypothesis.** Example: "the composite index starts with `status`, which is low-selectivity here, so the scan reads every tenant's rows."
7. **Choose the smallest change.** One index, one predicate rewrite, one statistics target, one pagination change, or one pool change. Prefer removing a redundant index.
8. **Cost the change.** State index size, write amplification, WAL/binlog/oplog volume, cache pressure, maintenance and lock taken at creation.
9. **Validate on a copy or fixture.** Use representative volume and distribution. Compare plan shape and timings before and after; declare warm or cold cache.
10. **Hand off, do not apply.** Return the DDL or query change, expected observation, rollback and what remains unmeasured. Index creation on a live table needs the engine's online form and a migration.
11. **Report.** Baseline, diagnosis, change, evidence, cost, rollback, residual risk and unverified assumptions.

### Plan reading

| Signal | First hypothesis | Confirm with |
|---|---|---|
| Sequential or collection scan on a selective predicate | Predicate not sargable, missing index, stale statistics | Estimated versus actual rows; expression, cast, collation. |
| Index exists but is unused | Type mismatch, function on column, wrong leading column, low selectivity | Plan predicates, index definition, statistics. |
| Nested loop with many loops | Outer row count underestimated | `actual rows × loops` versus estimate; join-column statistics. |
| Hash or sort spill | Memory too small for actual row width/count, or bad join order | Batches, temp blocks, spill counters. |
| Large estimate error on correlated columns | Per-column independence assumption | Correlation, distinct counts, extended statistics where supported. |
| Fast in a client, slow in the app | Generic plan, different parameters, pooled session state, extra round trips | Driver prepare settings, generic-plan form, pool mode. |
| Deep page gets slower | `OFFSET` rescans and discards rows | Plans at page 1 and page 100k; ordering index. |

Cost units are arbitrary, not milliseconds. Time comes from measurement. `actual rows` is an average per loop; multiply by `loops` before comparing or sizing memory.

### Index design

| Access pattern | Index shape | Note |
|---|---|---|
| Equality, then sort, then range | Composite B-tree in that order | Equality columns first, sort next, range last. |
| Multiple equality predicates | Composite over the equality columns | Order by selectivity only after measuring; leftmost prefix rules apply. |
| Hot subset | Partial or filtered index | Predicate must match the query, including parameterization. |
| Computed predicate | Expression index | The query must use the identical expression and collation. |
| Cover a read | Included columns or covering index | Widens the index and duplicates data; state the trade. |
| Ordered append-only data | BRIN where supported | Useless when physical order does not correlate. |
| JSON, array, text search | GIN or engine equivalent | Larger and slower to write; choose the operator class. |
| MongoDB equality, sort, range | ESR: equality, sort, range | Multikey and array fields change the rules. |

Every index adds insert, update and delete work, log volume, cache pressure, maintenance and disk. A unique index also enforces a constraint and is not removable merely because it looks unused. Distinguish "unused since statistics reset" from "provably unnecessary"; usage counters miss replica-only and constraint-enforcement work.

### Sargability and rewrites

- A function or cast on an indexed column usually prevents index use; rewrite the predicate or index the expression deliberately.
- Leading-wildcard `LIKE` cannot use a normal B-tree prefix; use trigram, full-text or a different access path.
- `OR` across different columns may become an index union or a scan; measure both.
- Deep `OFFSET` scans and discards; keyset pagination with a stable tiebreaker is usually the fix.
- `SELECT *` widens rows, defeats covering indexes and moves more data.
- N+1 belongs to `backend-data-access`; do not mask it with a database index.

### Pooling and connection lifecycle

| Decision | Check |
|---|---|
| Pool size | Compare the sum of all application pools with the database `max_connections` and the pooler's limit. |
| Per-instance versus external pooler | Count instances times pool size; an external pooler changes the arithmetic. |
| Session versus transaction pooling | Session state (`SET`, temp tables, advisory locks, prepared statements) must not leak across tenants. |
| Acquisition timeout | A saturated pool must fail fast with a clear error, not hang the request. |
| Leak detection | Long-held connections and idle-in-transaction sessions are leaks or bad boundaries. |
| Queueing | Past saturation, more connections increase contention and memory rather than throughput. |

Read the configured values; do not assume a framework default. Size to the database's real capacity and the pooler mode, not to the number of application threads.

## Correctness, security, performance and operations

### Correctness

- The plan must come from the same statement, parameters and settings as the problem. A plan from a different query proves nothing.
- A rewrite must preserve null semantics, ordering and duplicate behavior, not only return a similar-looking result.
- Row estimates come from statistics, not truth. Refresh statistics after a bulk change where the engine requires it.

### Security

- Treat SQL, bind values and plan output as sensitive: tenant identifiers, personal data and literals can appear. Redact before sharing.
- `EXPLAIN ANALYZE` executes the statement. On a write it can persist changes and fire triggers; refuse it on production writes.
- Do not paste connection strings, credentials or full result sets into a report.

### Performance

- Measure a baseline before changing anything and re-measure the same way. A single warm run or a plan on tiny data is not evidence.
- Prefer removing a redundant index to adding another. Check definitions, usage and constraints first.
- Raise statistics targets or add extended statistics only for columns that demonstrably misestimate; they cost analysis time and catalog space.
- Set memory per session or per statement for a known spill; do not raise a global setting without a budget for concurrent sorts and hashes.

### Operations

- Keep production review read-only unless an approved copy exists. Do not run unbounded `EXPLAIN ANALYZE` on a primary during peak load.
- Record the server major, extension availability, cache state, concurrency and whether the plan came from a replica. A plan that cannot be reproduced is an anecdote.
- Index creation can block writes. Use the engine's online or concurrent form where supported; a failed build may leave an invalid index.
- Watch statement statistics for regressions after a deploy, statistics change or data growth; plans legitimately change as distributions change.
- A benchmark declares representative volume and distribution, warm or cold cache, repeated runs and an isolated environment; never write-test production.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Indexing every predicate | Write latency and log volume rise, planner confused | Audit usage and duplication; remove or consolidate. |
| Wrong composite order | Range column before equality columns | Reorder to equality, sort, range; re-measure. |
| Cold-cache or tiny-data measurement | Plan differs at production scale | Declare dataset and cache state; re-measure at representative volume. |
| `EXPLAIN ANALYZE` on a production write | Rows changed, triggers fired, locks held | Stop, assess side effects, prefer plain `EXPLAIN` or a copy. |
| Pool too large | More contention, memory pressure, worse latency | Size to database capacity; measure acquisition wait. |
| Session-state leak through a pooler | `SET`, temp tables, locks or prepared statements cross tenants | Reset session state or use transaction pooling deliberately. |
| Invalid concurrent index | Index exists but queries ignore it | Check validity, drop and rebuild; do not ignore it. |
| Fabricated improvement | "10× faster" with no measurement | Retract; re-measure or report the change as unverified. |

Recovery: stop the unsafe statement, preserve the plan and settings, correct the measurement, then fix the earliest cause. If the server, schema or workload cannot be inspected, report `blocked` and name the missing evidence.

## Verification and completion criteria

The performance task is complete when:

- the engine, version, statement, parameters and environment are recorded;
- a baseline includes latency at percentiles, rows examined and returned, plan shape, buffers or equivalent, and cache state;
- the diagnosis quotes the first divergent node or access path with estimated versus actual rows;
- the smallest change is specified exactly, with index write/storage cost or the reason no DDL is needed;
- the change is re-measured on representative data twice, or explicitly marked unverified;
- a rollback exists (usually dropping the index or reverting the query);
- any remaining lock, statistics, pooling or replica confounder is stated;
- no speedup or check is claimed unless it was actually run.

## Related first-party skills

Load only what the task needs; genuinely planned cross-domain IDs are marked `(planned)`.

| Skill | Load when | Boundary |
|---|---|---|
| `database` | Shared persistence rules or family context is needed | Family entry point |
| `database-modeling` | The fix is an access path, key or deliberate denormalization | Data shape and invariants |
| `database-migrations` | An index or rewrite ships to a live system | Online build, sequencing and rollback |
| `database-transactions` | Contention, deadlocks or lock waits dominate | Isolation and retry policy |
| `database-reliability` | Replica lag, failover or capacity is the cause | Durability and topology |
| `postgresql-queries` | The target is PostgreSQL and plan evidence is needed | PostgreSQL plan and index evidence |
| `postgresql-schema` | Index DDL, types or constraints must change | Physical schema |
| `backend-data-access`, `backend-performance` | The single query is fine but the application repeats or waits | N+1, batching and end-to-end latency |
| `mysql-performance`, `sqlite-concurrency`, `mongodb-queries` (planned) | The target is MySQL, SQLite or MongoDB | Engine internals |

## External recommendations

`supabase-postgres` — optional, conditional, disabled by default (`enabled: false`). Source repository: https://github.com/supabase/agent-skills, selector `supabase-postgres-best-practices`, MIT, catalog-verified 2026-12-07 and re-checked 2026-12-08. It is relevant only when the detected stack is PostgreSQL on Supabase and the task touches query performance, index design, connection pooling, RLS-related performance or platform scaling. It is not bundled, not auto-installed and not a dependency of this repository; each skill's own license and notice must be checked at the pinned revision before enabling it, because a repository-level MIT license does not by itself prove every bundled asset is MIT. It does not know the target PostgreSQL major or the project's settings, so it never replaces a measured baseline or official documentation.

First-party fallback: this skill, `postgresql-queries`, `postgresql-schema` and the official PostgreSQL documentation below. For MySQL, SQLite, MongoDB or any non-Supabase PostgreSQL deployment the recommendation is **none**; use the matching engine skill and official engine documentation.

## Sources

- PostgreSQL 19, *Using EXPLAIN* (released 2026-11-19), accessed 2026-12-08: https://www.postgresql.org/docs/current/using-explain.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *The SQLite Query Optimizer Overview*, accessed 2026-12-08: https://sqlite.org/optoverview.html
- MongoDB, *Explain Results*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/reference/explain-results/
- `supabase/agent-skills`, optional external recommendation, MIT repository, catalog verification 2026-12-07, repository reviewed 2026-12-08: https://github.com/supabase/agent-skills

## Reference map

- [Measurement](references/measurement.md): load when capturing a baseline, choosing percentiles, or declaring dataset and cache state.
- [Plan reading](references/plan-reading.md): load when interpreting nodes, estimates, loops, buffers and spill.
- [Index design](references/index-design.md): load for composite order, covering, partial, expression, redundancy and write cost.
- [Pooling](references/pooling.md): load for pool sizing, pooler modes, session-state hazards and saturation symptoms.
- [Failure modes](references/failure-modes.md): load when diagnosing regressions, bloat, invalid indexes, plan flipping or recovery.
