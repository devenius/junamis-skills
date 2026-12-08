---
name: mongodb-queries
description: "Use when MongoDB read performance is the problem: designing compound, partial, TTL, text or multikey indexes, reading explain('executionStats') to diagnose COLLSCAN or in-memory SORT, writing and optimizing aggregation pipelines including $lookup and $facet, fixing deep skip pagination, handling regex/collation/type mismatches, and proving a query change with bounded keys and documents examined. The outcome is an index-backed query with evidence, not a guessed index."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mongodb
  category: data-persistence
  kind: capability
---

# MongoDB queries

## Purpose and activation

Own MongoDB read performance: index design, `explain` interpretation, aggregation construction, pagination, sort and collation behavior, and query rewrites. The outcome is a query whose `explain` shows bounded keys and documents examined, backed by an index designed for the actual predicate and sort.

Activate when:

- a query examines far more documents than it returns;
- `explain` shows `COLLSCAN`, a `SORT` stage or a huge `totalDocsExamined`;
- an aggregation spills to disk or runs `$lookup` per row;
- deep `skip` pagination is slow;
- a regex, case-insensitive or type-mismatched query ignores its index;
- an index must be added, changed or removed with cost evidence;
- sort order or collation differs between query and index;
- multikey array indexing produces too many keys.

Do not activate for document-shape redesign, replica-set/backup work or transaction semantics.

## When not to use

| Concern | Use instead |
|---|---|
| Documents near 16 MB, embedding decision | `mongodb-modeling` |
| Replica set, transactions, backup, shard key | `mongodb-operations` |
| Cross-engine measurement method | `database-performance` |
| Deploying an index change | `database-migrations` |
| N+1 from the ODM | `backend-data-access` |
| Relational query design | `sql` |
| Profiler and slow-query alerting | `observability` |

## Project discovery

| Area | Evidence to collect |
|---|---|
| Exact query | Filter, sort, projection, limit, skip, and the driver/ODM that generates it. |
| Baseline | `explain('executionStats')`: `nReturned`, `totalKeysExamined`, `totalDocsExamined`, stages, index used, `executionTimeMillis`. |
| Indexes | `db.collection.getIndexes()`, `$indexStats` usage, sizes, collation, partial filter, multikey fields. |
| Data | Collection count and size, field cardinality, BSON types, array lengths. |
| Workload | Call frequency, concurrency, read preference, replica lag, peak. |
| Version | Server major and FCV; explain fields and planner behavior differ. |
| Acceptance | A bounded ratio of keys/docs examined to returned, index-backed sort, and a stated cost budget. |

## Workflow

1. **Get the exact query and parameters.** Reproduce what the application sends, including added fields and default sorts.
2. **Capture the baseline.** Run `explain('executionStats')`, not a single timing. Record the metrics above.
3. **Diagnose the stage.** Collection scan, non-covered fetch, in-memory sort, multikey explosion, `$lookup` fan-out or memory spill.
4. **Inspect indexes and selectivity.** Existing fields, order, collation, partial filters, redundancy, `$indexStats`.
5. **Design the smallest change.** Apply ESR, match the sort to the index, move `$match` earlier, replace `$lookup` with embedding where the model allows, switch to range pagination.
6. **Estimate cost.** Write amplification, index size, memory, build time, and impact on other queries.
7. **Verify on realistic data.** Re-run `explain`; confirm keys/docs are bounded and the sort is index-backed; measure latency with the environment stated.
8. **Return, do not apply.** Provide the exact index or query change. Production index builds follow `mongodb-operations` and deployment approval.
9. **Report.** Baseline, diagnosis, change, cost, rollback (drop index), unmeasured risks.

### Compound index order (ESR)

Equality fields first, then Sort, then Range.

```javascript
// Query: { tenantId, status } sorted by createdAt desc, range on createdAt
{ tenantId: 1, status: 1, createdAt: -1 }   // E, E, S/R
```

- Field order matters: `(a, b)` serves `a` and `a, b`, not `b` alone.
- Sort direction must match the index or be its full reverse.
- A sort on multiple fields must match index order and direction.

### Reading explain

| Field / stage | Meaning | Goal |
|---|---|---|
| `COLLSCAN` | Full collection scan | Replace with `IXSCAN`. |
| `IXSCAN` | Index scan | Bounds should be selective. |
| `FETCH` | Document fetch after index | Reduce by covering or better index. |
| `SORT` | In-memory sort | Eliminate by matching index order. |
| `totalKeysExamined` | Index keys scanned | Close to `nReturned`. |
| `totalDocsExamined` | Documents read | Close to `nReturned`. |
| `nReturned` | Result size | Baseline for the ratios. |

`explain` does not execute writes; it reports what would happen. Use a copy for expensive pipelines.

## Correctness, security and operations

### Correctness

- A query matches only documents of the bracketed BSON type; `"123"` is not `123`.
- Null matches missing fields in many cases; be explicit with `$exists` or `$type` where it matters.
- `$or` branches each need index support, or one branch scans.
- `$expr` often cannot use an index; prefer plain field predicates.
- Regex: an anchored, case-sensitive prefix (`/^abc/`) can use an index; unanchored or `i` generally cannot. Normalize the field or use a text index for search.
- Multikey: a compound index can have at most one array field, and array bounds can explode.

### Security

- The profiler and query logs contain field values; restrict access and redact.
- Never interpolate untrusted input into a query object (`$where`, operator injection such as `{$ne: null}`); validate types.
- Index names and hints reveal schema; they are low sensitivity but still part of the data model.

### Operations

- Every index costs writes, memory and build time. Justify each.
- Build large indexes in the background during controlled windows (see `mongodb-operations`).
- Watch index size versus WiredTiger cache; too many indexes cause eviction and latency.
- Use `$indexStats` to find unused indexes before dropping; confirm no unique/partial constraint is relied on.
- Read preference affects latency and staleness; majority reads can be slower.

Version-dependent advice: plan-cache field names (`queryHash` versus `planCacheShapeHash`), cost-based plan selection (8.3), spill metrics (8.1/8.2) and explain fields vary by major. Verify on the target.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong compound order | Range/sort before equality | Reorder to ESR. |
| Sort not index-backed | `SORT` stage, 100 MB spill/fail | Match index order and direction. |
| Unanchored or `i` regex | `COLLSCAN` | Anchored prefix, normalized field or text index. |
| Multikey explosion | Keys examined per doc high | Redesign index or model. |
| Type mismatch | Silent misses | Check `$type`; fix data or query. |
| Deep `skip` | Linear slowdown | Range/keyset pagination with a unique tiebreaker. |
| Unindexed `$lookup` foreign field | Per-input-document scan | Index the foreign field or embed. |
| `$or` with unindexed branches | Scans | Index per branch or restructure. |
| Index-intersection assumption | Planner picks one index | Build a compound index. |
| Redundant indexes | Write overhead | `$indexStats`, then drop with evidence. |
| Over-indexing | Cache pressure | Remove unused indexes. |
| Fabricated improvement | Unmeasured claim | Re-run explain; never invent timings. |

## Verification and completion criteria

The query change is complete when:

- `explain('executionStats')` before and after shows bounded `totalKeysExamined`/`totalDocsExamined` relative to `nReturned`;
- the sort is index-backed (no `SORT` stage);
- multikey, type and collation effects are addressed;
- index write/storage cost is stated, with a drop-index rollback;
- the data volume and environment are stated; timings not measured on representative data are marked unverified;
- the exact index and query are provided, not applied to production without approval;
- no benchmark or query plan is reported as run unless it was.

## Related first-party skills

| Skill | Load when | Boundary |
|---|---|---|
| `mongodb` | Shared rules or deployment context | Family entry |
| `mongodb-modeling` | Shape determines query cost | Document design |
| `mongodb-operations` | Index build, profiler, replica reads, backup | Operations |
| `database-performance` | Cross-engine measurement and index cost | Method |
| `database-migrations` | Deploying an index change | Sequencing |
| `backend-data-access` | N+1, batching, ODM-generated queries | Application |
| `observability` | Profiler metrics and slow-query alerts | Monitoring |

## External recommendations

None. `catalog/external-skills.yaml` has no MongoDB-specific entry. First-party fallback is this skill, `mongodb`, and the official documentation below.

## Sources

- MongoDB, *Explain Results*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/reference/explain-results/
- MongoDB, *Indexes*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/indexes/
- MongoDB, *Aggregation Pipeline*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/core/aggregation-pipeline/
- MongoDB, *Release Notes*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/release-notes/

See `references/sources.md` for the full table and caveats.

## Reference map

- [Index design](references/index-design.md): load when choosing index type, field order or cost.
- [Explain](references/explain.md): load when diagnosing a plan or writing up evidence.
- [Aggregation and pagination](references/aggregation-and-pagination.md): load for pipelines, `$lookup`, `$facet`, memory limits and keyset paging.
- [Sources](references/sources.md): load when citing versions or URLs.
