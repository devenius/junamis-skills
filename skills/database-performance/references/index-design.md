# Index design

## When to load this reference

Load when choosing a composite column order, adding a covering or partial index, deciding whether an index is redundant, or explaining the write and storage cost of an index proposal. Load it after the access pattern is measured, not before.

## Derive the index from the query

For each expensive query, write the predicate, ordering and join columns in execution order:

1. Equality and `IN` columns first.
2. Sort columns next, in the direction the query needs.
3. Range predicate column last.
4. Join and covering columns after the key, depending on the engine.

This is the common B-tree ordering. It is not universal: skip-scan, bitmap combinations and engine-specific optimizations can change the answer. Measure.

## Column order

| Query shape | Candidate | Why |
|---|---|---|
| `WHERE tenant_id = ? AND status = ? ORDER BY created_at DESC LIMIT 50` | `(tenant_id, status, created_at DESC)` | Equality, equality, sort; supports the limit without a sort. |
| `WHERE tenant_id = ? AND created_at >= ?` | `(tenant_id, created_at)` | Equality then range. |
| `WHERE status = ? ORDER BY created_at` with a dominant status | Consider `(created_at)` with a partial predicate | A low-selectivity leading column may not help. |
| `WHERE a = ? AND b = ?` | `(a, b)` or `(b, a)` | Either can work for equality; order by measured selectivity and other queries. |
| `WHERE a = ? AND b > ? AND c = ?` | `(a, c, b)` | Equality columns before the range. |
| `WHERE lower(email) = ?` | Expression index on `lower(email)` | The query must use the same expression. |

Rules of thumb:

- A range column before an equality column usually wastes the rest of the index for that query.
- A leading column with very low selectivity may still work if every query filters on it; measure both.
- If one index serves several queries, document the compromises; an index tuned for one query can be useless for another.
- A composite index on `(a, b)` usually makes a separate index on `(a)` redundant. Verify usage and constraints before dropping.

## Index forms

| Form | Use when | Cost or caveat |
|---|---|---|
| B-tree | Equality, range, ordering, joins | Default; one per useful access path. |
| Composite | Multiple predicates or predicate plus sort | Wider and more write work. |
| Covering / `INCLUDE` | Hot read fetches few columns | Duplicates data; index-only scans depend on visibility. |
| Partial / filtered | Queries touch a stable subset | Predicate must match, including parameters. |
| Expression | Predicate is a function of columns | Maintenance cost; mismatch means no use. |
| Unique | Business rule and access path | Enforces a constraint; not removable by usage alone. |
| Hash | Equality only, rare | Rarely better than B-tree. |
| GIN / inverted | JSON, arrays, text search | Large, slower writes; choose the operator class. |
| GiST / SP-GiST | Ranges, geometry, nearest-neighbour | Operator class and lossy recheck matter. |
| BRIN | Huge, physically ordered tables | Tiny, but useless without correlation. |
| MongoDB single-field | Simple equality or sort | One index per query shape is not a strategy. |
| MongoDB compound | Multi-field filters and sorts | Follow equality, sort, range; multikey changes behavior. |

## Redundancy and usage

Audit before adding:

- List indexes with columns, order, predicate, uniqueness, size and usage.
- Mark exact duplicates and prefix duplicates (`(a)` versus `(a, b)`).
- Separate constraint indexes (unique, primary, exclusion) from pure access-path indexes.
- Distinguish "unused since the last statistics reset" from "unused by any workload". Counters miss replica queries, constraint enforcement and rare maintenance paths.
- Check invalid or failed concurrent builds; they consume maintenance but are ignored by queries.
- On MongoDB, check compound prefixes and indexes that duplicate a unique constraint.

Removing an index is a schema change: use `database-migrations`, verify the constraint is not needed, and keep a rollback.

## Write and storage cost model

Every index adds:

- insert, update and delete work for each indexed row;
- WAL, redo, binlog or oplog volume;
- buffer cache pressure and disk;
- vacuum, purge or compaction work;
- planner search space and possible misestimation;
- build time and lock during creation.

State the cost qualitatively and, when measured, quantitatively. Do not invent a percentage. "Adds one B-tree over 20 million rows; expected size and write amplification were not measured" is honest. A covering index can remove heap reads but widens every index entry; a partial index is smaller but only helps matching queries.

## Sargability

An index is usable only when the predicate can be expressed as a search over the index. Common blockers:

- a function or cast on the indexed column;
- implicit type conversion between column and parameter;
- leading-wildcard `LIKE`;
- `OR` across columns that cannot be combined;
- arithmetic on the column;
- a collation mismatch;
- a parameterized predicate the planner cannot bound.

Rewrites to consider: move the function to the parameter, add an expression index, split an `OR` into a `UNION ALL` of indexed branches, use range predicates instead of `date_trunc`, or keyset pagination instead of `OFFSET`.

## MongoDB specifics

- Equality, Sort, Range (ESR) is the usual compound order for a filter plus sort plus range.
- A multikey index (array field) has restrictions on compound keys and covered queries; verify on the server version.
- A covered query returns from the index without `FETCH`; confirm in `explain`.
- `totalKeysExamined` near `nReturned` suggests good bounds; a large gap suggests a non-selective or wrongly ordered index.
- TTL indexes delete documents over time; they are not a substitute for a retention model.
- Unique indexes enforce uniqueness but may treat missing fields in surprising ways; test the exact case.

## Proposal checklist

- [ ] The access pattern is measured, with statement and parameters.
- [ ] The proposed columns and order follow equality, sort, range for that query.
- [ ] Existing indexes were checked for exact, prefix and constraint redundancy.
- [ ] The index will actually be chosen; this was verified or marked unverified.
- [ ] Write, log, storage, cache and maintenance cost is stated.
- [ ] Creation uses the engine's online or concurrent form on a live table.
- [ ] A rollback (drop the index) and owner are named.
- [ ] No speedup is claimed without a before/after measurement.

## Sources

- PostgreSQL 19, *Using EXPLAIN*, accessed 2026-12-08: https://www.postgresql.org/docs/current/using-explain.html
- SQLite, *The SQLite Query Optimizer Overview*, accessed 2026-12-08: https://sqlite.org/optoverview.html
- MySQL 8.4 Reference Manual, *InnoDB Locking*, accessed 2026-12-08: https://dev.mysql.com/doc/refman/8.4/en/innodb-locking.html
- MongoDB, *Explain Results*, accessed 2026-12-08: https://www.mongodb.com/docs/manual/reference/explain-results/
