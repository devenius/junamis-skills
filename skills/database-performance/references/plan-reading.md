# Plan reading

## When to load this reference

Load when an execution plan must be interpreted: finding the first expensive node, comparing estimated and actual rows, explaining a join choice, or diagnosing spill and parallelism. Load it with the actual plan text and settings; do not reason from memory.

## Read in two passes

1. **Top-down for shape.** Identify the root operation and the tree: scans at the leaves, joins, aggregates, sorts and limits above them. A plan that ends in a large sort or a nested loop with many loops tells you where to look.
2. **Bottom-up for cost.** Find the node that produced or examined far more rows than its parent needed, or where actual time and buffers concentrate. Fix the earliest wrong input, not the loudest leaf.

Cost units are arbitrary. Time comes from measurement. Estimated rows are statistics-based guesses; actual rows are observations.

## Node vocabulary

| Node or term | Meaning | Typical concern |
|---|---|---|
| Sequential scan / `COLLSCAN` | Read every row or document | Fine for large fractions; bad for selective predicates. |
| Index scan / `IXSCAN` | Traverse an index, then fetch rows | Random heap fetches can dominate. |
| Bitmap index scan plus heap scan | Collect row locations, sort, then fetch | Good for medium selectivity; recheck adds cost. |
| Index-only scan / covered query | Answer from the index without heap fetch | Depends on visibility map or index coverage. |
| Nested loop | For each outer row, probe the inner side | Cost multiplies by loops; watch underestimated outer rows. |
| Hash join | Build a hash from one side, probe with the other | Spills when the build side exceeds memory. |
| Merge join | Both inputs sorted on the key | Needs sorted input or an index; can be cheap for large ordered sets. |
| Sort | Explicit ordering | `Sort Method` and memory/temp reveal spill. |
| Hash aggregate | Grouping in memory | Batches greater than one indicate spill. |
| Gather / parallel workers | Parallel execution | Rows and time are per worker; loops matter. |
| Limit | Stops early | A plan may be cheap only because of the limit. |
| `SORT` (MongoDB) | In-memory sort | No `SORT` stage usually means an index provided order. |
| `FETCH` (MongoDB) | Retrieve documents after index scan | High docs examined versus returned is a selectivity problem. |

## Estimated versus actual

The most useful comparison is not total cost but rows. For each node:

- Compare `rows` (estimate) with `actual rows` (observation).
- Multiply `actual rows` by `loops` before comparing totals or sizing memory.
- A large underestimate on the outer side of a nested loop multiplies work on the inner side. That is often the whole problem.
- A large overestimate can cause an unnecessary hash build or a bad join order.

Causes of misestimation:

| Cause | Evidence | Remedy |
|---|---|---|
| Stale statistics | Last analyze time, recent bulk load | Refresh statistics. |
| Sampled statistics miss skew | `most_common_vals`, histogram bounds | Raise target or add extended statistics where supported. |
| Correlated columns | Per-column estimates multiplied as if independent | Extended statistics or a rewritten predicate. |
| Expression predicate | Planner cannot use a plain column statistic | Expression index or a statistics object on the expression. |
| Parameter-sensitive plan | One parameter fast, another slow | Generic versus custom plan; split statements or force a plan deliberately. |
| Partitioned parent | Parent estimate ignores partition detail | Analyze partitions and parent as the version requires. |

On SQLite, statistics live in `sqlite_stat` tables and are loaded when the schema is read. Run `ANALYZE` or `PRAGMA optimize` to refresh them; if `sqlite_stat1` is edited directly, force a reread with `ANALYZE sqlite_schema`. A new connection is not required. A plan without statistics is a guess. On MySQL, check `ANALYZE TABLE` state and optimizer statistics; on MongoDB, the planner samples and may use heuristics or a cost-based ranker depending on version.

## Buffers, I/O and spill

- Buffer counters show cache hits versus reads. A plan that looks cheap but reads many blocks is I/O-bound.
- Temp blocks or spill counters show memory pressure. Raising memory is a local fix; a better join order or index may remove the need.
- Sort method (`quicksort`, `external merge`) and hash batches reveal whether work went to disk.
- On MongoDB, `totalKeysExamined` and `totalDocsExamined` versus `nReturned` are the equivalent selectivity signals. A covered query has an `IXSCAN` without a `FETCH` parent.

## Join diagnosis

| Shape | When it is reasonable | When it is suspect |
|---|---|---|
| Nested loop with small outer side | Selective outer, indexed inner | Outer estimate is far too low; loops in the thousands with a scan inner. |
| Hash join | Large unsorted inputs, enough memory | Build side spills repeatedly; a smaller input would fit. |
| Merge join | Inputs already ordered or index-ordered | Explicit sorts on both sides dominate. |
| Parallel plan | Large scans and aggregates, spare CPU | Small result, high startup, or contention on a busy host. |

Join order is chosen from estimates. Fix the estimate or the available access path before forcing an order. Disabling planner features is a diagnostic, not a production policy.

## Pagination and limits

- `LIMIT` can make a plan look fast because it stops early; the same query without the limit may be pathological.
- Deep `OFFSET` rescans and discards rows. Compare plans for page 1 and a deep page; the difference is the diagnosis.
- Keyset pagination needs a stable, unique tiebreaker; otherwise rows can repeat or disappear at boundaries.

## Engine-specific plan capture

| Engine | Safe first look | Executes? | Notes |
|---|---|---|---|
| PostgreSQL | `EXPLAIN` | No | Add `(COSTS OFF)` when sharing to avoid cost-as-time readings. |
| PostgreSQL | `EXPLAIN (ANALYZE, BUFFERS)` | Yes | Copy, replica or approved read-only statement only. |
| MySQL | `EXPLAIN`, `EXPLAIN FORMAT=JSON` | No | Actual-time variant exists only on supporting releases. |
| SQLite | `EXPLAIN QUERY PLAN` | No | High-level strategy, not per-node timing. |
| MongoDB | `explain("queryPlanner")` | No | Use `executionStats` for counts and time. |

## Common misreadings

- Treating cost as milliseconds.
- Comparing a node's actual rows without multiplying by loops.
- Blaming the index when the estimate is wrong.
- Assuming an index that exists is chosen.
- Reading a plan from a different query, parameter set or server version.
- Ignoring a `Filter` that removes most rows after an expensive scan.
- Forgetting that `EXPLAIN ANALYZE` on a write performs the write.

## Sources

- PostgreSQL 19, *Using EXPLAIN*, accessed 2026-12-08: https://www.postgresql.org/docs/current/using-explain.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- SQLite, *The SQLite Query Optimizer Overview*, accessed 2026-12-08: https://sqlite.org/optoverview.html
- SQLite, *ANALYZE*, accessed 2026-12-08: https://sqlite.org/lang_analyze.html
- MongoDB, *Explain Results*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/reference/explain-results/
