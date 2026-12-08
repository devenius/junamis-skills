# Explain

Load this when diagnosing a MongoDB plan or writing up query evidence.

## Getting a baseline

```javascript
db.orders.find({ tenantId: "t1", status: "open" }).sort({ createdAt: -1 }).limit(50)
  .explain("executionStats")
```

For a pipeline:

```javascript
db.orders.explain("executionStats").aggregate([
  { $match: { tenantId: "t1" } },
  { $group: { _id: "$status", n: { $sum: 1 } } },
  { $sort: { n: -1 } }
])
```

Use `allPlansExecution` to see rejected plans. Run on a copy for expensive or write-like work; `explain` for writes reports what would happen without applying it.

## Fields that matter

| Field | Meaning | Healthy sign |
|---|---|---|
| `queryPlanner.winningPlan` | Chosen plan tree | `IXSCAN` under `FETCH`, no `SORT`. |
| `queryPlanner.rejectedPlans` | Alternatives | Understand why they lost. |
| `executionStats.nReturned` | Documents returned | Denominator for ratios. |
| `executionStats.totalKeysExamined` | Index entries scanned | Near `nReturned`. |
| `executionStats.totalDocsExamined` | Documents read | Near `nReturned`. |
| `executionStats.executionTimeMillis` | Time including planning | Secondary to keys/docs. |
| `executionStats.allPlansExecution` | Trial phase of candidates | Shows why a plan flipped. |

Ratios: `totalKeysExamined / nReturned` and `totalDocsExamined / nReturned`. Both near 1 is the goal. `executionTimeMillis` is not representative when the plan is cached or hinted; do not quote it as steady-state latency.

## Stage names

- `COLLSCAN`: full scan. Replace with an index unless the collection is tiny or the query returns most of it.
- `IXSCAN`: index scan. Read `indexBounds` to see selectivity.
- `FETCH`: fetch documents after index. Reduce by covering or a better index.
- `SORT`: in-memory sort. Eliminate by matching index order. Can spill or fail.
- `PROJECTION`: projection applied.
- `OR`: union of index branches; each branch should be indexed.
- `GROUP`: grouping; may spill.
- `EQ_LOOKUP`: an optimized `$lookup` pushed into the plan.
- `SHARD_MERGE`, `SHARDING_FILTER`: sharded execution.

## Diagnosing common plans

| Observation | Diagnosis | Next step |
|---|---|---|
| `COLLSCAN` + `SORT` | No usable index | Design a compound index for filter + sort. |
| `IXSCAN` with huge `totalKeysExamined` | Low selectivity or multikey explosion | Reorder fields, add equality, or change the model. |
| `IXSCAN` then `FETCH` with high `totalDocsExamined` | Index not selective enough | Cover more fields or tighten bounds. |
| `SORT` stage | Sort order mismatches index | Match index order/direction. |
| `SORT_MERGE` | Multiple index scans merged for sort | Often a sign `$or` branches are indexed; verify cost. |
| `$lookup` stats: high `collectionScans` | Foreign field unindexed | Index the foreign field. |
| Aggregation `$sort` outside `$cursor` with spills | In-memory sort | Move `$match`/`$sort` earlier or index. |

## Plan cache and hints

- `queryHash`/`planCacheShapeHash` identify shapes; `planCacheKey` includes available indexes.
- Plans can flip after data growth or index changes. Reproduce with the real parameters.
- `hint()` forces an index for testing, not as a permanent fix without evidence.
- `db.collection.getPlanCache().clear()` only when you understand why the cached plan is wrong.

## Evidence write-up

Record:

1. server version, FCV and topology;
2. the exact query, parameters and data volume;
3. before metrics (keys, docs, returned, stages, index);
4. the change (index or rewrite);
5. after metrics, same conditions;
6. cost (index size, write amplification) and rollback;
7. what was not measured.

Never invent timings or plan output. If you could not run it, say so and give the command the user should run.
