# Reading EXPLAIN

## When to load this reference

Load when interpreting `EXPLAIN`, `EXPLAIN FORMAT=JSON`, `EXPLAIN ANALYZE`, `EXPLAIN FOR CONNECTION` or the optimizer trace, or when deciding whether a plan is safe to capture.

## Safety first

- `EXPLAIN` (without `ANALYZE`) plans the statement without executing it. It is the default for production review.
- `EXPLAIN ANALYZE` (MySQL 8.0.18+) executes the statement and reports actual timings and row counts. It runs `UPDATE`/`DELETE`/`INSERT` for real. Never run it on a production write; use a copy or an approved read-only statement.
- `EXPLAIN FOR CONNECTION <id>` explains a statement already running in another session; it does not execute a new one.

## Columns

| Column | JSON name | Meaning |
|---|---|---|
| `id` | `select_id` | SELECT number; `NULL` for a union result. |
| `select_type` | varies | `SIMPLE`, `PRIMARY`, `UNION`, `DEPENDENT SUBQUERY`, `DERIVED`, `MATERIALIZED`, ... |
| `table` | `table_name` | Table or derived name (`<derivedN>`, `<unionM,N>`). |
| `partitions` | `partitions` | Matching partitions; `NULL` if not partitioned. |
| `type` | `access_type` | Join/access type. |
| `possible_keys` | `possible_keys` | Indexes the optimizer considered. |
| `key` | `key` | Index actually chosen; may be outside `possible_keys` for a covering scan. |
| `key_len` | `key_length` | Bytes of the chosen key actually used; shows how many parts of a composite index are used. |
| `ref` | `ref` | Columns or constants compared to the index. |
| `rows` | `rows` | Estimated rows examined. |
| `filtered` | `filtered` | Estimated percentage of rows passing the table condition. |
| `Extra` | varies | Additional plan facts. |

`rows × filtered` estimates the rows passed to the next table. These are estimates; verify with actual counts on a copy.

## Access types, best to worst

1. `system` — single-row system table.
2. `const` — at most one matching row, read once.
3. `eq_ref` — one row per previous row, using a primary/unique `NOT NULL` index.
4. `ref` — all rows with a matching index value; good when few rows match.
5. `fulltext` — fulltext index.
6. `ref_or_null` — `ref` plus a `NULL` search.
7. `index_merge` — combines several indexes.
8. `unique_subquery` / `index_subquery` — index lookup replacing an `IN` subquery.
9. `range` — index range scan (`=`, `<>`, `>`, `BETWEEN`, `IN`, `LIKE`, `IS NULL`).
10. `index` — full index scan (better than `ALL` only when covering or reading in index order).
11. `ALL` — full table scan.

`ALL` on a small table or with a very selective `WHERE` that the engine can push down may still be fine; judge by rows and actual cost, not the label alone.

## Extra values

- `Using index` — covering index; no clustered lookup.
- `Using index condition` — index condition pushdown: part of the filter is evaluated in the index.
- `Using where` — the row was fetched and then filtered.
- `Using temporary` — an intermediate table, often for `GROUP BY`/`DISTINCT`/`ORDER BY`.
- `Using filesort` — a sort not satisfied by an index.
- `Using join buffer` — block nested loop / batched join.
- `Backward index scan` — descending index used.
- `Select tables optimized away` — aggregate answered from metadata (for example `MIN`/`MAX` on an indexed column).

Prioritize `Using temporary` and `Using filesort` on large row counts.

## JSON format

```sql
EXPLAIN FORMAT=JSON SELECT ...;
```

The JSON includes `query_block`, `cost_info` (`query_cost`, `read_cost`, `eval_cost`), per-table `rows_examined_per_scan`, `rows_produced_per_join`, `filtered`, `used_columns`, `attached_condition` and `possible_keys`. Use it when the tabular output hides why a table was ordered or filtered.

## EXPLAIN ANALYZE

```sql
-- on a copy, or a read-only statement
EXPLAIN ANALYZE SELECT ...;
```

Output is a tree with `actual time=... rows=... loops=...` per iterator. Compare actual rows with estimated `rows`:

- Estimate much lower than actual: stale statistics, skew, or a predicate the optimizer cannot model.
- Estimate much higher: correlated columns or a misleading histogram.
- Large `loops` with small per-loop time can still dominate total time.

Do not quote timings from a cold cache or a tiny dataset as production evidence.

## Optimizer trace

```sql
SET optimizer_trace = 'enabled=on';
SELECT ...;                       -- or EXPLAIN
SELECT TRACE FROM information_schema.OPTIMIZER_TRACE\G
SET optimizer_trace = 'enabled=off';
```

The trace shows considered access paths, cost comparisons and rewrites. It is large; use it for one statement at a time.

## SHOW WARNINGS

After `EXPLAIN`, `SHOW WARNINGS` shows the rewritten query, including implicit casts, merged derived tables and semijoin transformations. A predicate that looks sargable may have become a function call.

## Capture template

```text
Server: <version / variant>
Statement: <SQL with bind values>
Table: <SHOW CREATE TABLE output>
Indexes: <index list>
EXPLAIN: <plan>
Rows/actual: <if EXPLAIN ANALYZE on a copy>
Cache state: <warm / cold / unknown>
Dataset: <row counts>
Observed latency: <measured or "not measured">
```
