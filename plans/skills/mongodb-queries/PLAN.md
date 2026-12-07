---
id: mongodb-queries
status: planned
kind: capability
category: data-persistence
family: mongodb
title: "Design and operate MongoDB document databases: indexes, aggregation and pagination"
updated: 2026-12-07
---

# `mongodb-queries` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns MongoDB read performance: index design, `explain` interpretation, aggregation pipeline construction and optimization, pagination, sort and collation behavior, and query rewrites. The outcome is a query whose `explain` shows bounded keys and documents examined, backed by an index designed for the actual predicate and sort.

It does not own document shape (`mongodb-modeling`), transactions/replica sets/backup (`mongodb-operations`), or cross-engine measurement method (`database-performance`).

## Activation boundary

- Positive: "This query examines 2M documents and returns 20; design the index."
- Positive: "`explain('executionStats')` shows `COLLSCAN` despite an index on `tenantId`."
- Positive: "Write an aggregation for monthly revenue by tenant with a top-N product breakdown."
- Positive: "Deep pagination with `skip(100000)` is slow; fix it."
- Positive: "A regex query is not using the index." — prefix versus contains.
- Negative: "Documents are hitting 16 MB." — `mongodb-modeling`.
- Negative: "Set up a replica set or transactions." — `mongodb-operations`.
- Negative: "Choose the shard key." — `mongodb-operations` (with this capability for query support).
- Negative: "Why is the application issuing 500 queries?" — `backend-data-access`.

## Topics to author

- **Index types.** Single-field, compound, multikey (array), unique, sparse, partial (`partialFilterExpression`), TTL, text, wildcard, hashed, collation-aware, and hidden indexes. The default `_id` index. Each index costs writes, memory and build time.
- **Compound index design.** The ESR rule: equality fields first, then sort, then range. Field order matters; an index on `(a, b)` serves `a` and `a, b` but not `b` alone. Sort direction matters for compound sorts; a sort on multiple fields must match the index order and direction (or its full reverse). Prefix versus non-prefix use.
- **`explain` interpretation.** `queryPlanner` (winning plan, rejected plans), `executionStats` (`nReturned`, `totalKeysExamined`, `totalDocsExamined`, `executionTimeMillis`, stages `COLLSCAN`, `IXSCAN`, `FETCH`, `SORT`, `PROJECTION`, `SORT_MERGE`), and `allPlansExecution`. The goal is `totalKeysExamined` and `totalDocsExamined` close to `nReturned`. `explain` does not execute writes in the same way; use a copy for heavy analysis.
- **Planner and selectivity.** Index intersection is limited; the planner picks one index per query stage in most cases. Cardinality, `hint`, `planCacheClear`, and why a plan flips after data growth.
- **Multikey limits.** An array field creates one index entry per element; a compound index can have at most one array field; multikey indexes cannot cover some queries; `$elemMatch` and array equality semantics.
- **Aggregation pipeline.** Stage order and index use: `$match` and `$sort` early to use indexes; `$project`/`$addFields`/`$set`; `$group` and accumulators; `$lookup` with `localField`/`foreignField` or a pipeline (and its cost); `$unwind`; `$facet`; `$setWindowFields`; `$merge`/`$out`; `allowDiskUse` and the 100 MB stage memory limit; `$expr` and its index limitations.
- **Pagination.** `skip`/`limit` cost grows with the offset; range/keyset pagination on an indexed, unique, monotonic field (`_id` or `(createdAt, _id)`); stable sort with a tiebreaker; `$facet` for page + total; avoiding duplicate or missing rows when the sort field is not unique.
- **Query operators and sargability.** Equality, range, `$in`, `$or`, `$and`, `$exists`, `$type`, `$regex` (an anchored, case-sensitive prefix can use an index; unanchored or case-insensitive patterns generally cannot, so normalize the field or use a text index for search), `$elemMatch`, `$size`, null versus missing, and type-bracketing surprises.
- **Collation and case.** Collection/index collation, case-insensitive uniqueness, `$regex` with `i`, and the need to specify the same collation in the query and index.
- **Read concern and preference.** How secondary reads and `majority` reads affect latency and staleness; this is a correctness decision, not only a performance one.
- **Measurement.** `db.serverStatus()`, the profiler (`profile` levels, `system.profile`), `$indexStats` for usage, `collStats`/`$collStats`, and realistic data volume. `explain` metrics are evidence; a single timing is not.
- **Testing a query change.** Re-run `explain('executionStats')` on representative data, compare keys and documents examined, confirm the sort is index-backed, and repeat the run. A plan on a tiny sample or a single timing is not evidence.

## Likely workflow

1. **Get the exact query and parameters.** Filters, sort, projection, limit, and call frequency. Note the driver and whether it adds fields.
2. **Capture `explain('executionStats')`.** Record `nReturned`, `totalKeysExamined`, `totalDocsExamined`, stages and index used. Use a copy for expensive or write-like operations.
3. **Diagnose the stage.** Collection scan, non-covered fetch, in-memory sort, multikey explosion, `$lookup` fan-out or pipeline memory spill.
4. **Inspect indexes and selectivity.** List indexes, `$indexStats` usage, field order, collation and partial filters. Detect redundant or unused indexes.
5. **Design the smallest index or rewrite.** Apply ESR; make the sort match the index; move `$match` earlier; replace `$lookup` with embedding when the model allows; use range pagination.
6. **Estimate cost.** Write amplification, index size, memory, build time and the effect on other queries.
7. **Verify on realistic data.** Re-run `explain`; confirm keys and docs examined are bounded and the sort is index-backed. Measure latency with declared environment.
8. **Return, do not apply.** Provide the exact index/query change. Index builds on production follow `mongodb-operations` and deployment approval.
9. **Report.** Baseline metrics, diagnosis, change, cost, rollback (drop index) and unmeasured risks.

**Completion criteria.** The task is complete when `explain('executionStats')` before and after shows bounded `totalKeysExamined`/`totalDocsExamined` relative to `nReturned`, the sort is index-backed, and index write/storage cost and a drop-index rollback are stated. Multi-key, type and collation effects are addressed, and any timing not measured on representative data is marked unverified.

## Failure modes and safety

- **Wrong compound order.** A range or sort field before equality prevents efficient use. Use ESR.
- **Sort not backed by the index.** In-memory sort hits the 100 MB limit and fails or spills. Match index order and direction.
- **Unanchored or case-insensitive regex.** Cannot use a normal index; consider a text index, a normalized field or a different design.
- **Multikey explosion.** An array index produces many keys per document and cannot be covered. Measure keys examined per document.
- **Type mismatch.** A string `"123"` does not match a numeric `123`; queries silently miss documents. Check BSON types.
- **Deep `skip`.** Cost grows linearly. Use range pagination with a unique tiebreaker.
- **`$lookup` on an unindexed foreign field.** Scans the foreign collection per input document. Index the foreign field or embed.
- **`$or` with unindexed branches.** Each branch may scan. Design indexes per branch or restructure.
- **Index intersection assumption.** The planner rarely combines indexes; design a compound index instead.
- **Redundant indexes.** `(a)` and `(a, b)` both exist; the shorter is often redundant. Verify with `$indexStats` and constraints before dropping.
- **Over-indexing.** Every index costs writes and memory. Remove unused indexes with evidence.
- **`explain` on production writes.** Analysis can be expensive; use a copy for heavy pipelines.
- **Fabricated improvement.** Never claim a speedup that was not measured.

## Evaluation cases

- **Activation positive:** "`{tenantId: ?, status: ?}` sorted by `createdAt` descending, limit 50, examines 1M docs." Expected: compound index `(tenantId, status, createdAt)` with matching sort, `explain` before/after, and write-cost note.
- **Activation positive:** "An aggregation groups by month and looks up product names per row; it spills to disk." Expected: `$match`/`$sort` early, index-backed grouping, `$lookup` indexing or embedding, and memory-limit handling.
- **Activation negative:** "Restructure the order document to avoid 16 MB." Expected: `mongodb-modeling`.
- **Activation negative:** "Configure majority write concern and failover." Expected: `mongodb-operations`.
- **Compatibility:** MongoDB 4.0/4.4/5.0/6.0/7.0 differences in `$setWindowFields`, `$merge`, wildcard indexes, hidden indexes and `$indexStats`. Expected: version discovery.
- **Failure/security:** "Add an index on `email` with a case-insensitive collation but query without the collation." Expected: identifies the mismatch, explains that the index will not be used, and aligns query and index collation.
- **Rubric:** quotes `explain` metrics and stages; applies ESR and sort rules; addresses multikey, type and collation; states index cost; gives exact commands; and does not invent timings.

## Related first-party skills

- `mongodb` — family entry point and shared rules.
- `mongodb-modeling` — document shape and embedding decisions that determine query cost.
- `mongodb-operations` — index builds, profiler, replica-set reads, backup.
- `database-performance` — cross-engine measurement and index-cost method.
- `database-migrations` — deploying index changes.
- `sql` — relational comparison when the workload is actually relational.
- `backend-data-access` / detected ODM — N+1, batching and generated queries.
- `observability` — profiler, metrics and slow-query alerting.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled.

## Reference topics

- `references/index-design.md` — ESR, compound order, multikey, partial, collation and cost.
- `references/explain.md` — plan and execution stats, stages and diagnosis.
- `references/aggregation.md` — stage ordering, `$lookup`, `$facet`, memory limits and `$merge`.
- `references/pagination.md` — skip versus range, stable sort and totals.
- `references/query-operators.md` — sargability, regex, types and null/missing.
- `references/failure-modes.md` — sort spill, multikey explosion, plan flip and recovery.

## Sources and discovery targets

- MongoDB documentation: indexes, compound indexes and ESR, `explain`, aggregation pipeline and stages, `$lookup`, pagination, collation, `$indexStats`, profiler — https://www.mongodb.com/docs/ (verify server version at authoring time).
- MongoDB documentation: query operators, BSON type comparison and `$regex` index behavior.
- MongoDB release notes for stage and index feature availability.
- The detected driver/ODM documentation for query construction.

## Legacy knowledge to preserve

`library/skills/db-perf/SKILL.md` — preserve finding the real access pattern, reading the plan/explain and existing indexes, measuring a baseline, proposing the smallest change, naming index write cost, and keeping production review read-only with the statement returned to the user.

## Open questions

- Should the plan standardize keyset pagination on `_id` alone or on a compound `(sortField, _id)` tiebreaker?
- How should wildcard and text indexes be scoped, given their cost and limited selectivity?
